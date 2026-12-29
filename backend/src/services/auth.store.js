import bcrypt from 'bcryptjs';
import { pool, verificarEsquemaCore } from '../config/db.js';

/**
 * Almacén híbrido de autenticación centralizada (Esquema `core`).
 * - Si PostgreSQL (`sga_fis_epn` con `core.*`) está activo, ejecuta consultas SQL parametrizadas reales.
 * - Si aún no se levanta PostgreSQL en desarrollo local, opera con un espejo en memoria
 *   con los mismos 4 roles globales (`ESTUDIANTE`, `DOCENTE`, `GESTOR`, `ADMIN`) y `permisos_modulo`.
 */
let usarPostgres = false;

const usuariosMemoria = [
  {
    id: 1,
    correo: 'admin@epn.edu.ec',
    nombre_completo: 'Coordinación General FIS-EPN',
    password_hash: '$2a$10$8z4eElfJJmPeyC2afGcTROwTHZBAWbvbaIrkoQHNP2zI2i6Eg/tG.', // Admin123*
    activo: true,
    roles: ['ADMIN'],
    permisos: {}
  },
  {
    id: 2,
    correo: 'gestor@epn.edu.ec',
    nombre_completo: 'Gestor de Servicios FIS-EPN',
    password_hash: '$2a$10$chSlC2MofMAxzkjfyVOw5.XyoFV0BYn4MqqJfJXVifwP2kotzk3rG', // Gestor123*
    activo: true,
    roles: ['GESTOR'],
    permisos: {
      'grupo-2': ['ENCARGADO_LABORATORIO'],
      'grupo-3': ['OPERADOR_AUDIOVISUAL'],
      'grupo-4': ['AYUDANTE_CATEDRA'],
      'grupo-5': ['SECRETARIA'],
      'grupo-6': ['ENCARGADO_CANCHAS'],
      'grupo-7': ['PSICOLOGO']
    }
  },
  {
    id: 3,
    correo: 'docente@epn.edu.ec',
    nombre_completo: 'Dr. Marcos Córdova (Docente)',
    password_hash: '$2a$10$XDgoJeMOvS0dX4ZCxbTXkee9D.x.28VLnuPGLPSb2fNBEu0DdkDg2', // Docente123*
    activo: true,
    roles: ['DOCENTE'],
    permisos: {}
  },
  {
    id: 4,
    correo: 'estudiante@epn.edu.ec',
    nombre_completo: 'Ana Pérez (Estudiante FIS-EPN)',
    password_hash: '$2a$10$ENCtCbfu/eoLH6HJCaVw8.71XS5QWzafdhHkr.nBEqkBq50k8xIgK', // Estu123*
    activo: true,
    roles: ['ESTUDIANTE'],
    permisos: {}
  }
];

let siguienteId = 5;

export async function inicializarAuthStore() {
  usarPostgres = await verificarEsquemaCore();
  if (!usarPostgres) {
    console.warn(
      '[ADVERTENCIA] PostgreSQL (esquema core.*) no disponible. ' +
        'El Hub operará en modo espejo memoria-local solo para pruebas de desarrollo; ' +
        'no usar para evaluación final.'
    );
  }
  return usarPostgres ? 'postgresql (core.*)' : 'memoria-local (espejo core.*)';
}

export function obtenerModoAuth() {
  return usarPostgres ? 'postgresql' : 'memoria-local';
}

async function hidratarRolesYPermisosPG(usuarioBase) {
  const rolesRes = await pool.query(
    `SELECT r.codigo
     FROM core.usuario_roles ur
     JOIN core.roles r ON r.id = ur.rol_id
     WHERE ur.usuario_id = $1
     ORDER BY r.id ASC`,
    [usuarioBase.id]
  );

  const permisosRes = await pool.query(
    `SELECT modulo, permiso
     FROM core.permisos_modulo
     WHERE usuario_id = $1 AND activo = TRUE
     ORDER BY modulo ASC, permiso ASC`,
    [usuarioBase.id]
  );

  const permisos = {};
  for (const row of permisosRes.rows) {
    if (!permisos[row.modulo]) permisos[row.modulo] = [];
    permisos[row.modulo].push(row.permiso);
  }

  return {
    ...usuarioBase,
    roles: rolesRes.rows.map((r) => r.codigo),
    permisos
  };
}

export async function buscarPorCorreo(correo) {
  const limpio = String(correo || '').trim().toLowerCase();
  if (!limpio) return null;

  if (usarPostgres) {
    const { rows } = await pool.query(
      `SELECT id, correo, nombre_completo, password_hash, activo, creado_en
       FROM core.usuarios
       WHERE LOWER(correo) = $1
       LIMIT 1`,
      [limpio]
    );
    if (!rows[0]) return null;
    return hidratarRolesYPermisosPG(rows[0]);
  }

  return usuariosMemoria.find((u) => u.correo === limpio) || null;
}

export async function buscarPorId(id) {
  const idNum = Number(id);
  if (!Number.isInteger(idNum) || idNum <= 0) return null;

  if (usarPostgres) {
    const { rows } = await pool.query(
      `SELECT id, correo, nombre_completo, password_hash, activo, creado_en
       FROM core.usuarios
       WHERE id = $1
       LIMIT 1`,
      [idNum]
    );
    if (!rows[0]) return null;
    return hidratarRolesYPermisosPG(rows[0]);
  }

  return usuariosMemoria.find((u) => u.id === idNum) || null;
}

export async function crearUsuario({ nombre_completo, correo, password }) {
  const correoLimpio = String(correo || '').trim().toLowerCase();
  const nombreLimpio = String(nombre_completo || '').trim();

  const existente = await buscarPorCorreo(correoLimpio);
  if (existente) {
    const err = new Error('El correo institucional ya se encuentra registrado');
    err.statusCode = 409;
    err.expose = true;
    throw err;
  }

  const password_hash = await bcrypt.hash(String(password), 10);

  if (usarPostgres) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const insertUser = await client.query(
        `INSERT INTO core.usuarios (correo, nombre_completo, password_hash, activo)
         VALUES ($1, $2, $3, TRUE)
         RETURNING id, correo, nombre_completo, password_hash, activo, creado_en`,
        [correoLimpio, nombreLimpio, password_hash]
      );
      const usuario = insertUser.rows[0];

      await client.query(
        `INSERT INTO core.roles (codigo, descripcion)
         VALUES ('ESTUDIANTE', 'Consulta, reserva, solicita o se inscribe en servicios')
         ON CONFLICT (codigo) DO NOTHING`
      );

      await client.query(
        `INSERT INTO core.usuario_roles (usuario_id, rol_id)
         SELECT $1, id FROM core.roles WHERE codigo = 'ESTUDIANTE'
         ON CONFLICT (usuario_id, rol_id) DO NOTHING`,
        [usuario.id]
      );

      await client.query('COMMIT');
      return {
        ...usuario,
        roles: ['ESTUDIANTE'],
        permisos: {}
      };
    } catch (dbErr) {
      await client.query('ROLLBACK');
      if (dbErr.code === '23505') {
        const conflict = new Error('El correo institucional ya se encuentra registrado');
        conflict.statusCode = 409;
        conflict.expose = true;
        throw conflict;
      }
      throw dbErr;
    } finally {
      client.release();
    }
  }

  const nuevo = {
    id: siguienteId++,
    correo: correoLimpio,
    nombre_completo: nombreLimpio,
    password_hash,
    activo: true,
    roles: ['ESTUDIANTE'],
    permisos: {}
  };
  usuariosMemoria.push(nuevo);
  return nuevo;
}

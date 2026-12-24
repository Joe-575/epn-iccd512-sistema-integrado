const bcrypt = require('bcryptjs');

/**
 * Almacén de usuarios para pruebas locales inmediatas (Parte 1-3).
 * Cumple exactamente con el SRS (RF-01 a RF-04, RN-10, RNF-06):
 * - Contraseñas cifradas con bcrypt
 * - Roles: ADMINISTRADOR y ESTUDIANTE
 * - Campo activo (baja lógica)
 * En la Parte 4 se conecta directamente a public.usuarios en PostgreSQL.
 */
const usuariosMemoria = [
  {
    id: 1,
    nombre_completo: 'Administrador General EPN',
    correo: 'admin@epn.edu.ec',
    password_hash: bcrypt.hashSync('Admin123*', 10),
    rol: 'ADMINISTRADOR',
    activo: true,
    fecha_creacion: new Date().toISOString()
  },
  {
    id: 2,
    nombre_completo: 'Joel Velez (Estudiante EPN)',
    correo: 'estudiante@epn.edu.ec',
    password_hash: bcrypt.hashSync('Estu123*', 10),
    rol: 'ESTUDIANTE',
    activo: true,
    fecha_creacion: new Date().toISOString()
  }
];

let siguienteId = 3;

async function buscarPorCorreo(correo) {
  const limpio = String(correo || '').trim().toLowerCase();
  return usuariosMemoria.find((u) => u.correo === limpio) || null;
}

async function buscarPorId(id) {
  return usuariosMemoria.find((u) => u.id === Number(id)) || null;
}

async function crearUsuario({ nombre_completo, correo, password, rol = 'ESTUDIANTE' }) {
  const correoLimpio = String(correo || '').trim().toLowerCase();
  const existente = await buscarPorCorreo(correoLimpio);
  if (existente) {
    const err = new Error('El correo institucional ya se encuentra registrado.');
    err.statusCode = 409;
    err.expose = true;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, 10);
  const nuevo = {
    id: siguienteId++,
    nombre_completo: String(nombre_completo || '').trim(),
    correo: correoLimpio,
    password_hash,
    rol: rol === 'ADMINISTRADOR' ? 'ADMINISTRADOR' : 'ESTUDIANTE',
    activo: true,
    fecha_creacion: new Date().toISOString()
  };
  usuariosMemoria.push(nuevo);
  return nuevo;
}

module.exports = {
  buscarPorCorreo,
  buscarPorId,
  crearUsuario
};

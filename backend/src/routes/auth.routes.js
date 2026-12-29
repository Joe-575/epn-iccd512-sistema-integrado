import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/env.js';
import {
  buscarPorCorreo,
  buscarPorId,
  crearUsuario
} from '../services/auth.store.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * Construye el payload JWT estándar de la Sección 6.3 (`exp`: 2h).
 */
function firmarToken(usuario) {
  return jwt.sign(
    {
      sub: usuario.id,
      correo: usuario.correo,
      nombre: usuario.nombre_completo,
      roles: usuario.roles || ['ESTUDIANTE'],
      permisos: usuario.permisos || {}
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function serializarUsuario(usuario) {
  return {
    id: usuario.id,
    correo: usuario.correo,
    nombre: usuario.nombre_completo,
    nombre_completo: usuario.nombre_completo,
    roles: usuario.roles || ['ESTUDIANTE'],
    permisos: usuario.permisos || {}
  };
}

// POST /api/v1/auth/register — Registro público (asigna rol ESTUDIANTE)
router.post('/register', async (req, res, next) => {
  try {
    const nombre = (req.body?.nombre_completo ?? req.body?.nombre ?? '').trim();
    const correo = (req.body?.correo ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const detalles = [];
    if (!nombre) detalles.push('El nombre completo es obligatorio.');
    if (!correo) detalles.push('El correo institucional es obligatorio.');
    else if (!correo.endsWith('@epn.edu.ec')) {
      detalles.push('Debe utilizar un correo institucional válido (@epn.edu.ec).');
    }
    if (!password || password.length < 6) {
      detalles.push('La contraseña debe tener al menos 6 caracteres.');
    }

    if (detalles.length > 0) {
      return res.status(400).json({
        error: detalles[0],
        detalles
      });
    }

    const nuevo = await crearUsuario({
      nombre_completo: nombre,
      correo,
      password
    });

    const token = firmarToken(nuevo);
    const user = serializarUsuario(nuevo);

    return res.status(201).json({
      token,
      user,
      data: { id: user.id, token, user }
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/auth/login — Valida credenciales y retorna { token, user }
router.post('/login', async (req, res, next) => {
  try {
    const correo = (req.body?.correo ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!correo || !password) {
      return res.status(400).json({
        error: 'Ingrese su correo institucional y contraseña',
        detalles: ['correo y password son campos requeridos']
      });
    }

    const usuario = await buscarPorCorreo(correo);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        error: 'Credenciales incorrectas o cuenta inactiva'
      });
    }

    const coincide = await bcrypt.compare(password, usuario.password_hash);
    if (!coincide) {
      return res.status(401).json({
        error: 'Credenciales incorrectas o cuenta inactiva'
      });
    }

    const token = firmarToken(usuario);
    const user = serializarUsuario(usuario);

    return res.status(200).json({
      token,
      user,
      data: { token, user }
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/auth/me — Devuelve el perfil y permisos vigentes del usuario autenticado
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const usuario = await buscarPorId(req.user.id);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    const user = serializarUsuario(usuario);
    return res.status(200).json({
      user,
      data: user
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/auth/logout — Cierra sesión en cliente (limpieza de token)
router.post('/logout', (_req, res) => {
  return res.status(200).json({
    data: { ok: true, mensaje: 'Sesión cerrada correctamente' }
  });
});

export default router;

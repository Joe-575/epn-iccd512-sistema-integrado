const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');
const { buscarPorCorreo, buscarPorId, crearUsuario } = require('../services/auth.store');
const { verificarToken } = require('../middlewares/auth.middleware');

const router = express.Router();

function firmarToken(usuario) {
  return jwt.sign(
    {
      id: usuario.id,
      nombre_completo: usuario.nombre_completo,
      correo: usuario.correo,
      rol: usuario.rol
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// POST /api/v1/auth/register (RF-01, RF-02)
router.post('/register', async (req, res, next) => {
  try {
    const { nombre_completo, correo, password } = req.body || {};

    if (!nombre_completo || !correo || !password) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Todos los campos (nombre completo, correo institucional y contraseña) son obligatorios.'
      });
    }

    if (!String(correo).toLowerCase().endsWith('@epn.edu.ec')) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Debe utilizar un correo institucional válido (@epn.edu.ec).'
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        ok: false,
        mensaje: 'La contraseña debe tener al menos 6 caracteres.'
      });
    }

    const nuevo = await crearUsuario({
      nombre_completo,
      correo,
      password,
      rol: 'ESTUDIANTE'
    });

    const token = firmarToken(nuevo);
    return res.status(201).json({
      ok: true,
      mensaje: 'Cuenta creada exitosamente.',
      token,
      usuario: {
        id: nuevo.id,
        nombre_completo: nuevo.nombre_completo,
        correo: nuevo.correo,
        rol: nuevo.rol
      }
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/auth/login (RF-03, RF-04, RNF-06)
router.post('/login', async (req, res, next) => {
  try {
    const { correo, password } = req.body || {};
    if (!correo || !password) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Ingrese su correo institucional y contraseña.'
      });
    }

    const usuario = await buscarPorCorreo(correo);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales incorrectas o cuenta inactiva.'
      });
    }

    const coincide = await bcrypt.compare(String(password), usuario.password_hash);
    if (!coincide) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Credenciales incorrectas o cuenta inactiva.'
      });
    }

    const token = firmarToken(usuario);
    return res.json({
      ok: true,
      mensaje: 'Inicio de sesión exitoso.',
      token,
      usuario: {
        id: usuario.id,
        nombre_completo: usuario.nombre_completo,
        correo: usuario.correo,
        rol: usuario.rol
      }
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/auth/me (Verifica sesión activa desde el Portal o desde cualquier Submódulo)
router.get('/me', verificarToken, async (req, res, next) => {
  try {
    const usuario = await buscarPorId(req.usuario.id);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ ok: false, mensaje: 'Usuario no válido o inactivo.' });
    }
    return res.json({
      ok: true,
      usuario: {
        id: usuario.id,
        nombre_completo: usuario.nombre_completo,
        correo: usuario.correo,
        rol: usuario.rol
      }
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

/**
 * Middleware compartido para validar el token JWT emitido por el Login Principal.
 * Inyecta req.usuario = { id, nombre_completo, correo, rol } para cualquier submodulo.
 */
function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      mensaje: 'No autenticado. Inicie sesión en el Módulo Principal.'
    });
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.usuario = {
      id: payload.id,
      nombre_completo: payload.nombre_completo,
      correo: payload.correo,
      rol: payload.rol
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Sesión expirada o token inválido. Vuelva a iniciar sesión.'
    });
  }
}

/**
 * Middleware RBAC para restringir rutas por rol ('ADMINISTRADOR', 'ESTUDIANTE').
 */
function requerirRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ ok: false, mensaje: 'Usuario no autenticado.' });
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        ok: false,
        mensaje: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}.`
      });
    }
    return next();
  };
}

module.exports = { verificarToken, requerirRol };

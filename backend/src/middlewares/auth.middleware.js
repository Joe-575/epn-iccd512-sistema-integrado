import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';

/**
 * Verifica `Authorization: Bearer <token>` y coloca `req.user`
 * con la estructura del Contrato (Sección 6.3 y 6.4):
 * `{ id, correo, nombre, roles, permisos }`
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: Number(payload.sub ?? payload.id),
      correo: payload.correo,
      nombre: payload.nombre || payload.nombre_completo,
      roles: Array.isArray(payload.roles) ? payload.roles : [],
      permisos:
        payload.permisos && typeof payload.permisos === 'object'
          ? payload.permisos
          : {}
    };
    return next();
  } catch (_err) {
    return res.status(401).json({ error: 'No autenticado' });
  }
}

/**
 * Exige que el usuario autenticado posea al menos uno de los roles globales indicados:
 * `ESTUDIANTE` | `DOCENTE` | `GESTOR` | `ADMIN` (Sección 6.4).
 */
export function requireRole(...roles) {
  const rolesPermitidos = roles.flat().map((r) => String(r).toUpperCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    const tieneRol = Array.isArray(req.user.roles) &&
      req.user.roles.some((rol) => rolesPermitidos.includes(String(rol).toUpperCase()));

    if (!tieneRol) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    return next();
  };
}

/**
 * Permite acceso a `ADMIN` o a quien tenga el permiso específico activo
 * en `req.user.permisos[modulo]` (ej. `requireModulePermission('grupo-4', 'AYUDANTE_CATEDRA')`).
 */
export function requireModulePermission(modulo, permiso) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }

    const esAdmin =
      Array.isArray(req.user.roles) && req.user.roles.includes('ADMIN');
    const permisosModulo = req.user.permisos?.[modulo];
    const tienePermiso =
      Array.isArray(permisosModulo) && permisosModulo.includes(permiso);

    if (!esAdmin && !tienePermiso) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    return next();
  };
}

export const auth = {
  requireAuth,
  requireRole,
  requireModulePermission
};

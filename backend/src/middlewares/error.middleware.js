/**
 * Middleware de rutas API inexistentes (HTTP 404 — Sección 4.2).
 */
export function rutaNoEncontrada(_req, res) {
  return res.status(404).json({
    error: 'Recurso no encontrado'
  });
}

/**
 * Manejador global de errores conforme a la tabla HTTP de la Sección 4.2:
 * `{ "error": "Mensaje claro", "detalles": [...] }`
 */
export function manejadorErrores(err, req, res, _next) {
  console.error(`[ERROR API] ${req.method} ${req.originalUrl}:`, err.message);
  const status = Number(err.statusCode || err.status) || 500;
  const mensajePublico =
    err.expose || status < 500 ? err.message : 'Error interno del servidor';

  const respuesta = { error: mensajePublico };
  if (Array.isArray(err.detalles) && err.detalles.length > 0) {
    respuesta.detalles = err.detalles;
  }

  return res.status(status).json(respuesta);
}

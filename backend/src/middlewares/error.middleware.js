/**
 * Manejador global de errores para aislar fallos de cualquier submodulo
 * sin que el servidor Express principal se detenga.
 */
function manejadorErrores(err, req, res, _next) {
  console.error(`[ERROR API] ${req.method} ${req.originalUrl}:`, err.message);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    ok: false,
    mensaje: err.expose ? err.message : 'Error interno en el módulo solicitado.',
    detalle: process.env.NODE_ENV === 'production' ? undefined : err.message
  });
}

module.exports = { manejadorErrores };

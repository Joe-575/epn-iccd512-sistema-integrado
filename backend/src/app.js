const path = require('path');
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const { verificarToken, requerirRol } = require('./middlewares/auth.middleware');
const { manejadorErrores } = require('./middlewares/error.middleware');
const { cargarSubmodulos } = require('./loader/submodulos.loader');

const app = express();

app.use(cors());
app.use(express.json());

// 1. Recursos visuales compartidos por TODOS los grupos (/shared/theme.css y /shared/navbar.js)
const rutaFrontendPadre = path.resolve(__dirname, '../../frontend');
app.use('/shared', express.static(path.join(rutaFrontendPadre, 'shared')));

// 2. Autenticación centralizada (SSO con JWT)
app.use('/api/v1/auth', authRoutes);

// 3. Cargar los 7 submódulos del curso protegidos con el Fusible Anti-Caídas
console.log('--- Inicializando Submódulos del Sistema Universitario EPN ---');
const estadoModulos = cargarSubmodulos(app, {
  verificarToken,
  requerirRol
});

// 4. Endpoint para que el Módulo Principal muestre las 7 tarjetas y su estado real
app.get('/api/v1/sistema/modulos', verificarToken, (_req, res) => {
  res.json({
    ok: true,
    sistema: 'Sistema de Gestión de Recursos y Servicios Universitarios — EPN',
    modulos: estadoModulos
  });
});

app.get('/api/v1/health', (_req, res) => {
  res.json({
    ok: true,
    servicio: 'portal-principal-epn',
    modulosActivos: estadoModulos.filter((m) => m.estado === 'activo').length,
    totalModulos: estadoModulos.length
  });
});

// 5. Vistas del Módulo Principal (Login y Dashboard de Proyectos)
app.use('/', express.static(rutaFrontendPadre));

// 6. Manejador global de errores (evita caídas del proceso Node)
app.use(manejadorErrores);

module.exports = app;

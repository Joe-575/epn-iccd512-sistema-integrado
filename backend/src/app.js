import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { pool } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import { auth } from './middlewares/auth.middleware.js';
import {
  manejadorErrores,
  rutaNoEncontrada
} from './middlewares/error.middleware.js';
import { cargarSubmodulos } from './loader/submodulos.loader.js';
import {
  inicializarAuthStore,
  obtenerModoAuth
} from './services/auth.store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // 1. Inicializar almacén de autenticación central (`core.*` en PostgreSQL o espejo local)
  const modoDescripcion = await inicializarAuthStore();
  console.log(`--- Autenticación central inicializada en modo: ${modoDescripcion} ---`);

  // 2. Servir recursos compartidos del Shell (Sección 7.1):
  //    /shared/css/epn_fis.css, /shared/js/auth-client.js, /shared/js/shell.js
  const rutaFrontendHub = path.resolve(__dirname, '../../frontend');
  app.use('/shared', express.static(path.join(rutaFrontendHub, 'shared')));

  // 3. Endpoints centrales de autenticación JWT (Sección 6.2)
  app.use('/api/v1/auth', authRoutes);

  // 4. Cargar los 7 módulos del curso pasando { pool, auth } (Secciones 1, 4 y 7)
  console.log('--- Montando los 7 Módulos Oficiales de SGA-FIS-Integracion ---');
  const estadoModulos = await cargarSubmodulos(app, { pool, auth });

  // 5. Catálogo de navegación y estado de los 7 módulos para el Shell y el Portal
  app.get('/api/v1/sistema/modulos', auth.requireAuth, (_req, res) => {
    return res.status(200).json({
      data: estadoModulos,
      sistema: 'Sistema Unificado FIS-EPN (SGA-FIS-Integracion)',
      modoAuth: obtenerModoAuth(),
      modulos: estadoModulos
    });
  });

  // 6. Health check global del Hub
  app.get('/api/v1/health', (_req, res) => {
    return res.status(200).json({
      modulo: 'hub-sga-fis',
      ok: true,
      modoAuth: obtenerModoAuth(),
      modulosActivos: estadoModulos.filter((m) => m.estado === 'activo').length,
      totalModulos: estadoModulos.length
    });
  });

  // 7. Respuesta 404 JSON estándar para cualquier endpoint /api no registrado
  app.use('/api', rutaNoEncontrada);

  // 8. Vistas estáticas del Hub (/login.html, /index.html, /js/*)
  app.use('/', express.static(rutaFrontendHub));

  // 9. Manejador global de errores JSON (Sección 4.2)
  app.use(manejadorErrores);

  return app;
}

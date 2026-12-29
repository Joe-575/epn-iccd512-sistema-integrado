import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rutaCatalogo = path.resolve(__dirname, '../config/modulos.json');
const catalogoModulos = JSON.parse(fs.readFileSync(rutaCatalogo, 'utf-8'));

function tieneContenidoReal(directorio) {
  if (!fs.existsSync(directorio)) return false;
  const entradas = fs
    .readdirSync(directorio)
    .filter((nombre) => nombre !== '.gitkeep' && nombre !== '.DS_Store');
  return entradas.length > 0;
}

function resolverRutaSubmodulo(raizProyecto, mod) {
  const candidatos = [
    path.join(raizProyecto, 'submodulos', mod.carpeta),
    path.join(raizProyecto, 'modulos', mod.carpeta)
  ];
  return candidatos.find((dir) => tieneContenidoReal(dir)) || null;
}

function leerManifiestoFrontend(carpetaFrontend, mod) {
  const archivoMeta = path.join(carpetaFrontend, 'module.meta.json');
  if (fs.existsSync(archivoMeta)) {
    const raw = JSON.parse(fs.readFileSync(archivoMeta, 'utf-8'));
    return {
      tieneManifiesto: true,
      meta: {
        id: raw.id || mod.id,
        nombre: raw.nombre || mod.nombre,
        nombreCorto: raw.nombreCorto || mod.nombreCorto,
        rutaInicial: raw.rutaInicial || `${mod.ruta_frontend}/views/index.html`,
        enlaces: Array.isArray(raw.enlaces) ? raw.enlaces : []
      }
    };
  }

  // Respaldo tolerante si el grupo aún no agrega module.meta.json
  let rutaDetectada = null;
  if (fs.existsSync(path.join(carpetaFrontend, 'views', 'index.html'))) {
    rutaDetectada = `${mod.ruta_frontend}/views/index.html`;
  } else if (fs.existsSync(path.join(carpetaFrontend, 'index.html'))) {
    rutaDetectada = `${mod.ruta_frontend}/index.html`;
  }

  return {
    tieneManifiesto: false,
    meta: {
      id: mod.id,
      nombre: mod.nombre,
      nombreCorto: mod.nombreCorto,
      rutaInicial: rutaDetectada,
      enlaces: rutaDetectada
        ? [
            {
              label: `Inicio — ${mod.nombreCorto}`,
              ruta: rutaDetectada,
              roles: ['ESTUDIANTE', 'DOCENTE', 'GESTOR', 'ADMIN']
            }
          ]
        : []
    }
  };
}

/**
 * FUSIBLE CARGADOR DE SUBMÓDULOS (Contrato de Integración — Secciones 1, 3, 4 y 7)
 * Monta automáticamente los 7 grupos del curso:
 *  - Backend:  importa `backend/src/routes/index.js` (`createModuleRouter({ pool, auth })`) en `/api/v1/grupo-X`
 *  - Frontend: sirve `frontend/` en `/modulos/grupo-X/` y registra `frontend/module.meta.json`
 */
export async function cargarSubmodulos(app, { pool, auth }) {
  const raizProyecto = path.resolve(__dirname, '../../../');
  const estadoModulos = [];

  for (const mod of catalogoModulos) {
    const rutaGrupo = resolverRutaSubmodulo(raizProyecto, mod);

    const infoEstado = {
      ...mod,
      urlEntrada: null,
      enlaces: [],
      tieneManifiesto: false,
      estado: 'pendiente', // 'activo' | 'pendiente' | 'error'
      detalleEstado: `Submódulo aún no vinculado en submodulos/${mod.carpeta}`
    };

    if (!rutaGrupo) {
      estadoModulos.push(infoEstado);
      continue;
    }

    try {
      // 1. Montar Router Express 5 desde backend/src/routes/index.js (Sección 4.1)
      const archivoRoutes = path.join(rutaGrupo, 'backend', 'src', 'routes', 'index.js');
      if (!fs.existsSync(archivoRoutes)) {
        throw new Error('No se encontró backend/src/routes/index.js');
      }

      const moduloImportado = await import(pathToFileURL(archivoRoutes).href);
      const createModuleRouter =
        moduloImportado.default || moduloImportado.createModuleRouter;

      if (typeof createModuleRouter !== 'function') {
        throw new Error(
          'backend/src/routes/index.js debe exportar por defecto createModuleRouter({ pool, auth })'
        );
      }

      const routerGrupo = await createModuleRouter({ pool, auth });
      if (!routerGrupo) {
        throw new Error('createModuleRouter({ pool, auth }) no devolvió un Router válido');
      }

      app.use(mod.prefijo_api, routerGrupo);

      // 2. Montar vistas estáticas y leer frontend/module.meta.json (Sección 7)
      const carpetaFrontend = path.join(rutaGrupo, 'frontend');
      if (!fs.existsSync(carpetaFrontend)) {
        throw new Error('No se encontró la carpeta frontend/ en el submódulo');
      }

      const { tieneManifiesto, meta } = leerManifiestoFrontend(carpetaFrontend, mod);
      if (!meta.rutaInicial) {
        throw new Error(
          'Falta frontend/module.meta.json (o una vista inicial en frontend/views/index.html)'
        );
      }

      app.get(mod.ruta_frontend, (_req, res) => {
        res.redirect(meta.rutaInicial);
      });

      app.use(mod.ruta_frontend, express.static(carpetaFrontend));

      infoEstado.estado = 'activo';
      infoEstado.tieneManifiesto = tieneManifiesto;
      infoEstado.nombre = meta.nombre || mod.nombre;
      infoEstado.nombreCorto = meta.nombreCorto || mod.nombreCorto;
      infoEstado.urlEntrada = meta.rutaInicial;
      infoEstado.enlaces = meta.enlaces;
      infoEstado.detalleEstado = tieneManifiesto
        ? 'Integrado conforme al contrato (API + module.meta.json)'
        : 'Activo (aviso: falta frontend/module.meta.json)';

      console.log(
        `  [OK] ${mod.id.toUpperCase()} (${mod.nombreCorto}) -> Frontend: ${meta.rutaInicial} | API: ${mod.prefijo_api}`
      );
    } catch (err) {
      infoEstado.estado = 'error';
      infoEstado.detalleEstado = err.message;
      console.error(
        `  [FUSIBLE ACTIVADO] ${mod.id.toUpperCase()} (${mod.nombreCorto}) aislado por error: ${err.message}`
      );
    }

    estadoModulos.push(infoEstado);
  }

  return estadoModulos;
}

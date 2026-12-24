const fs = require('fs');
const path = require('path');
const express = require('express');
const catalogoModulos = require('../config/modulos.json');

/**
 * FUSIBLE CARGADOR DE SUBMÓDULOS
 * Intenta montar el backend (API) y frontend estático de cada uno de los 7 grupos.
 * Si un grupo aún no está conectado o tiene un error grave en su código,
 * se captura el fallo para que el Sistema Principal y los demás grupos sigan funcionando.
 */
function cargarSubmodulos(app, contextoCompartido) {
  const raizProyecto = path.resolve(__dirname, '../../../');
  const carpetaSubmodulos = path.join(raizProyecto, 'submodulos');
  const estadoModulos = [];

  for (const mod of catalogoModulos) {
    const rutaGrupo = path.join(carpetaSubmodulos, mod.carpeta);
    const infoEstado = {
      ...mod,
      apiBase: `/api/v1/${mod.slug}`,
      urlEntrada: null,
      estado: 'pendiente', // 'activo' | 'pendiente' | 'error'
      detalleEstado: 'Submódulo aún no vinculado en /submodulos'
    };

    if (!fs.existsSync(rutaGrupo)) {
      estadoModulos.push(infoEstado);
      continue;
    }

    try {
      // 1. Verificar punto de entrada Backend: backend/src/module.js
      const archivoBackend = path.join(rutaGrupo, 'backend', 'src', 'module.js');
      if (!fs.existsSync(archivoBackend)) {
        throw new Error('No se encontró el conector backend/src/module.js');
      }

      const exportado = require(archivoBackend);
      // Soporta tanto exportar un Router directo como una función fábrica (contexto) => router
      const routerGrupo =
        typeof exportado === 'function' && exportado.name !== 'router'
          ? exportado(contextoCompartido)
          : exportado;

      if (!routerGrupo) {
        throw new Error('backend/src/module.js no exportó un Router válido de Express.');
      }

      app.use(`/api/v1/${mod.slug}`, routerGrupo);

      // 2. Verificar carpeta Frontend y detectar automáticamente index.html
      const carpetaFrontend = path.join(rutaGrupo, 'frontend');
      if (!fs.existsSync(carpetaFrontend)) {
        throw new Error('No se encontró la carpeta frontend/ en el submódulo.');
      }

      let rutaIndexRelativa = null;
      if (fs.existsSync(path.join(carpetaFrontend, 'views', 'index.html'))) {
        rutaIndexRelativa = `/${mod.slug}/views/index.html`;
      } else if (fs.existsSync(path.join(carpetaFrontend, 'index.html'))) {
        rutaIndexRelativa = `/${mod.slug}/index.html`;
      } else {
        throw new Error('No se encontró frontend/views/index.html ni frontend/index.html');
      }

      // Redirigir /<slug> a la vista principal real del grupo
      app.get(`/${mod.slug}`, (_req, res) => {
        res.redirect(rutaIndexRelativa);
      });
      app.use(`/${mod.slug}`, express.static(carpetaFrontend));

      infoEstado.estado = 'activo';
      infoEstado.urlEntrada = `/${mod.slug}`;
      infoEstado.detalleEstado = 'Operativo e integrado correctamente';
      console.log(`  [OK] Grupo ${mod.grupo} (${mod.slug}) -> ${rutaIndexRelativa} | API: /api/v1/${mod.slug}`);
    } catch (err) {
      infoEstado.estado = 'error';
      infoEstado.detalleEstado = err.message;
      console.error(`  [FUSIBLE ACTIVADO] Grupo ${mod.grupo} (${mod.slug}) aislado por error: ${err.message}`);
    }

    estadoModulos.push(infoEstado);
  }

  return estadoModulos;
}

module.exports = { cargarSubmodulos };

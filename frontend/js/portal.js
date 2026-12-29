(async function () {
  if (!window.AuthClient || !window.AuthClient.isAuthenticated()) return;

  const user = window.AuthClient.getUser();
  const rolesUsuario = (user.roles || []).map((r) => String(r).toUpperCase());

  const saludo = document.getElementById('saludo-usuario');
  saludo.textContent = `Hola, ${user.nombre || user.nombre_completo || user.correo}`;

  const bannerPermisos = document.getElementById('resumen-permisos');
  const modulosConSubrol = Object.entries(user.permisos || {}).filter(
    ([, lista]) => Array.isArray(lista) && lista.length > 0
  );
  if (modulosConSubrol.length > 0) {
    const detalle = modulosConSubrol
      .map(([mod, lista]) => `${mod}: [${lista.join(', ')}]`)
      .join(' • ');
    bannerPermisos.textContent = `Permisos específicos de módulo activos en su sesión: ${detalle}`;
    bannerPermisos.classList.remove('hidden');
  }

  function escaparHTML(texto) {
    return String(texto ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const contenedor = document.getElementById('contenedor-modulos');

  try {
    const resp = await window.AuthClient.apiFetch('/api/v1/sistema/modulos');
    const body = await resp.json();

    if (!resp.ok) {
      contenedor.innerHTML = `<div class="flash flash-error">${escaparHTML(body.error || 'Error al consultar módulos')}</div>`;
      return;
    }

    const modulos = Array.isArray(body.data) ? body.data : body.modulos || [];
    const activos = modulos.filter((m) => m.estado === 'activo').length;

    document.getElementById('kpi-activos').textContent = String(activos);
    document.getElementById('kpi-total').textContent = String(modulos.length);
    document.getElementById('kpi-modo-db').textContent =
      body.modoAuth === 'postgresql' ? 'PostgreSQL' : 'Local';

    contenedor.innerHTML = modulos
      .map((mod) => {
        const esActivo = mod.estado === 'activo';
        const esError = mod.estado === 'error';

        const badgeClase = esActivo
          ? 'badge-ok'
          : esError
          ? 'badge-danger'
          : 'badge-muted';

        const badgeTexto = esActivo
          ? '● Disponible'
          : esError
          ? '⚠ Fusible: Error'
          : '○ Submódulo pendiente';

        const enlacesRol = (mod.enlaces || []).filter((item) => {
          if (!Array.isArray(item.roles) || item.roles.length === 0) return true;
          return item.roles.some((r) => rolesUsuario.includes(String(r).toUpperCase()));
        });

        const chipsEnlaces =
          esActivo && enlacesRol.length > 1
            ? `<div class="module-quick-links">
                ${enlacesRol
                  .map(
                    (l) =>
                      `<a href="${escaparHTML(l.ruta)}" class="btn btn-secondary btn-sm">${escaparHTML(l.label)}</a>`
                  )
                  .join('')}
               </div>`
            : '';

        const accionPrincipal = esActivo
          ? `<a href="${escaparHTML(mod.urlEntrada)}" class="btn btn-primary" style="width:100%;">
               Abrir ${escaparHTML(mod.nombreCorto || mod.nombre)} →
             </a>`
          : `<div style="display:flex;gap:8px;">
               <button type="button" class="btn btn-secondary" style="flex:1;" disabled>
                 ${esError ? 'Aislado por fusible' : 'No clonado en /submodulos'}
               </button>
               <a href="${escaparHTML(mod.repositorio)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" title="Ver repositorio oficial del Grupo ${mod.grupo} en GitHub">
                 GitHub ↗
               </a>
             </div>`;

        return `
          <article class="card module-card ${esActivo ? 'is-ready' : ''}">
            <div>
              <div class="module-card-top">
                <div class="module-icon">${mod.icono || '📦'}</div>
                <span class="badge ${badgeClase}">${badgeTexto}</span>
              </div>
              <div class="module-meta-line">
                Grupo ${mod.grupo} • ID: ${escaparHTML(mod.id)} • Esquema: ${escaparHTML(mod.esquema_bd)}
              </div>
              <h2>${escaparHTML(mod.nombre)}</h2>
              <p>${escaparHTML(mod.descripcion)}</p>
            </div>

            <div>
              <div class="module-spec">
                <div><strong>API:</strong> <code>${escaparHTML(mod.prefijo_api)}</code></div>
                <div><strong>Frontend:</strong> <code>${escaparHTML(mod.ruta_frontend)}/</code></div>
                <div><strong>Estado:</strong> ${escaparHTML(mod.detalleEstado)}</div>
              </div>
              ${chipsEnlaces}
              ${accionPrincipal}
            </div>
          </article>
        `;
      })
      .join('');
  } catch (err) {
    contenedor.innerHTML = `<div class="flash flash-error">No se pudo cargar el catálogo de módulos: ${escaparHTML(err.message)}</div>`;
  }
})();

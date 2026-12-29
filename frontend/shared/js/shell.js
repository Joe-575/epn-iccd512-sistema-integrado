/**
 * SHELL VISUAL COMPARTIDO — SGA-FIS-Integracion (Referencia Grupo 2)
 * Archivo oficial: /shared/js/shell.js (Contrato Sección 7.1 y 7.2)
 *
 * Construye de forma no destructiva alrededor del `<main>` de cada vista:
 *  1. `.utility-bar` (institución, escala tipográfica A-/A/A+ y modo Claro/Oscuro)
 *  2. `header.epn-header` (botón de drawer, escudo FIS-EPN, miga de pan, usuario + roles y cierre de sesión)
 *  3. `.epn-rail` colapsable y `.glass-drawer` con navegación dinámica entre los 7 módulos según rol
 */
(function () {
  const RAIL_KEY = 'sga_fis_rail_collapsed';
  const esLogin = window.location.pathname.endsWith('/login.html');
  if (esLogin) return;

  if (!window.AuthClient) {
    console.error('[Shell] /shared/js/auth-client.js debe cargarse antes que /shared/js/shell.js');
    return;
  }

  if (!window.AuthClient.requireAuth()) {
    return;
  }

  function detectarModuloActualEnURL() {
    const match = window.location.pathname.match(/^\/modulos\/(grupo-[1-7])(\/|$)/);
    return match ? match[1] : null;
  }

  function filtrarEnlacesPorRol(enlaces, rolesUsuario) {
    if (!Array.isArray(enlaces)) return [];
    return enlaces.filter((item) => {
      if (!Array.isArray(item.roles) || item.roles.length === 0) return true;
      return item.roles.some((r) => rolesUsuario.includes(String(r).toUpperCase()));
    });
  }

  function escaparHTML(texto) {
    return String(texto ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function cargarCatalogoModulos() {
    try {
      const resp = await window.AuthClient.apiFetch('/api/v1/sistema/modulos');
      if (!resp.ok) return [];
      const body = await resp.json();
      return Array.isArray(body.data) ? body.data : Array.isArray(body.modulos) ? body.modulos : [];
    } catch (_err) {
      return [];
    }
  }

  function montarShell() {
    if (document.getElementById('epn-fis-shell-header')) return;

    const user = window.AuthClient.getUser();
    if (!user) return;

    const rolesUsuario = (user.roles || []).map((r) => String(r).toUpperCase());
    const moduloActualId = detectarModuloActualEnURL();

    // 1. Utility Bar
    const utilityBar = document.createElement('div');
    utilityBar.className = 'utility-bar';
    utilityBar.innerHTML = `
      <div class="utility-bar-inner">
        <div class="utility-inst">
          <span>Escuela Politécnica Nacional</span>
          <span class="utility-dot">•</span>
          <span>Facultad de Ingeniería de Sistemas (SGA-FIS)</span>
        </div>
        <div class="utility-controls" aria-label="Accesibilidad y apariencia">
          <button type="button" class="utility-btn" data-scale-action="dec" title="Reducir tamaño de fuente">A-</button>
          <button type="button" class="utility-btn" data-scale-action="reset" title="Tamaño de fuente estándar">A</button>
          <button type="button" class="utility-btn" data-scale-action="inc" title="Aumentar tamaño de fuente">A+</button>
          <button type="button" class="utility-btn" id="epn-theme-toggle" title="Alternar modo claro u oscuro"></button>
        </div>
      </div>
    `;

    // 2. Header Institucional
    const header = document.createElement('header');
    header.id = 'epn-fis-shell-header';
    header.className = 'epn-header';

    const rolesBadges = rolesUsuario
      .map((rol) => `<span class="epn-role-tag">${escaparHTML(rol)}</span>`)
      .join('');

    header.innerHTML = `
      <div class="epn-header-inner">
        <div class="epn-header-left">
          <button type="button" class="epn-drawer-trigger" id="epn-open-drawer" aria-label="Abrir menú de módulos">
            ☰ Módulos
          </button>
          <a href="/" class="epn-brand">
            <span class="epn-crest">EPN • FIS</span>
            <span>Sistema Unificado</span>
          </a>
          <div class="epn-breadcrumb">
            <span class="epn-breadcrumb-sep">/</span>
            <span class="epn-module-chip" id="epn-current-module-label">
              ${moduloActualId ? escaparHTML(moduloActualId.toUpperCase()) : 'Portal Principal'}
            </span>
          </div>
        </div>
        <div class="epn-header-right">
          ${moduloActualId ? '<a href="/" class="btn btn-secondary btn-sm">← Portal</a>' : ''}
          <div class="epn-user-pill">
            <span>${escaparHTML(user.nombre || user.nombre_completo || user.correo)}</span>
            ${rolesBadges}
          </div>
          <button type="button" class="epn-logout-btn" id="epn-logout-btn">Salir</button>
        </div>
      </div>
    `;

    // 3. Glass Drawer + Backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'glass-backdrop';
    backdrop.id = 'epn-glass-backdrop';

    const drawer = document.createElement('aside');
    drawer.className = 'glass-drawer';
    drawer.id = 'epn-glass-drawer';
    drawer.setAttribute('aria-label', 'Navegación de los 7 módulos FIS-EPN');
    drawer.innerHTML = `
      <div class="glass-drawer-header">
        <h2>Subsistemas FIS-EPN (7 Grupos)</h2>
        <button type="button" class="glass-drawer-close" id="epn-close-drawer">✕</button>
      </div>
      <div class="glass-drawer-body" id="epn-drawer-list">
        <p style="font-size:0.86rem;color:var(--ink-muted);">Cargando módulos...</p>
      </div>
    `;

    // 4. Workspace con Rail Lateral Colapsable + Contenido existente (<main>)
    const workspace = document.createElement('div');
    workspace.className = 'epn-workspace';

    const railCollapsed = localStorage.getItem(RAIL_KEY) === '1';
    const rail = document.createElement('aside');
    rail.className = `epn-rail${railCollapsed ? ' is-collapsed' : ''}`;
    rail.id = 'epn-side-rail';
    rail.innerHTML = `
      <nav class="epn-rail-nav" id="epn-rail-nav" aria-label="Menú lateral rápido">
        <div class="epn-rail-section">Navegación</div>
        <a href="/" class="epn-rail-link ${!moduloActualId ? 'is-active' : ''}" title="Portal Principal">
          <span class="epn-rail-icon">🏛️</span>
          <span class="epn-rail-label">Portal Principal</span>
        </a>
        <div class="epn-rail-section">Módulos (G1–G7)</div>
        <div id="epn-rail-modules"></div>
      </nav>
      <button type="button" class="epn-rail-collapse-btn" id="epn-rail-toggle" title="Colapsar o expandir barra lateral">
        ${railCollapsed ? '»' : '« Colapsar menú'}
      </button>
    `;

    const contentWrap = document.createElement('div');
    contentWrap.className = 'epn-content';

    // Mover el <main> existente sin destruir nodos ni event listeners del módulo
    const mainExistente = document.querySelector('main');
    if (mainExistente) {
      contentWrap.appendChild(mainExistente);
    } else {
      const nuevoMain = document.createElement('main');
      while (document.body.firstChild) {
        nuevoMain.appendChild(document.body.firstChild);
      }
      contentWrap.appendChild(nuevoMain);
    }

    workspace.appendChild(rail);
    workspace.appendChild(contentWrap);

    document.body.prepend(workspace);
    document.body.prepend(header);
    document.body.prepend(utilityBar);
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    // Eventos de Tema y Escala Tipográfica
    const btnTheme = document.getElementById('epn-theme-toggle');
    function actualizarEtiquetaTema() {
      const actual = document.documentElement.getAttribute('data-theme') || 'light';
      btnTheme.textContent = actual === 'dark' ? '☀ Claro' : '🌙 Oscuro';
    }
    actualizarEtiquetaTema();

    btnTheme.addEventListener('click', () => {
      window.AuthClient.toggleTheme();
      actualizarEtiquetaTema();
    });

    utilityBar.querySelectorAll('[data-scale-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const actual =
          parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue('--font-scale')
          ) || 1;
        const accion = btn.getAttribute('data-scale-action');
        if (accion === 'inc') window.AuthClient.setFontScale(actual + 0.08);
        else if (accion === 'dec') window.AuthClient.setFontScale(actual - 0.08);
        else window.AuthClient.setFontScale(1);
      });
    });

    // Eventos de Drawer, Rail y Logout
    function abrirDrawer(abierto) {
      drawer.classList.toggle('is-open', abierto);
      backdrop.classList.toggle('is-open', abierto);
    }
    document.getElementById('epn-open-drawer').addEventListener('click', () => abrirDrawer(true));
    document.getElementById('epn-close-drawer').addEventListener('click', () => abrirDrawer(false));
    backdrop.addEventListener('click', () => abrirDrawer(false));

    const railToggle = document.getElementById('epn-rail-toggle');
    railToggle.addEventListener('click', () => {
      const colapsado = rail.classList.toggle('is-collapsed');
      localStorage.setItem(RAIL_KEY, colapsado ? '1' : '0');
      railToggle.textContent = colapsado ? '»' : '« Colapsar menú';
    });

    document.getElementById('epn-logout-btn').addEventListener('click', () => {
      window.AuthClient.logout();
    });

    // Poblar los 7 módulos dinámicamente en el Rail y el Glass Drawer
    cargarCatalogoModulos().then((modulos) => {
      const railContainer = document.getElementById('epn-rail-modules');
      const drawerList = document.getElementById('epn-drawer-list');
      const labelActual = document.getElementById('epn-current-module-label');

      if (!modulos.length) {
        drawerList.innerHTML =
          '<p style="font-size:0.85rem;color:var(--ink-muted);">No hay módulos disponibles.</p>';
        return;
      }

      if (moduloActualId) {
        const encontrado = modulos.find((m) => m.id === moduloActualId);
        if (encontrado && labelActual) {
          labelActual.textContent = `G${encontrado.grupo} • ${encontrado.nombreCorto || encontrado.nombre}`;
        }
      }

      railContainer.innerHTML = modulos
        .map((mod) => {
          const esActivo = mod.estado === 'activo';
          const seleccionado = mod.id === moduloActualId;
          const enlacesVisibles = filtrarEnlacesPorRol(mod.enlaces, rolesUsuario);
          const destino = esActivo ? escaparHTML(mod.urlEntrada) : '#';

          const sublinksHTML =
            seleccionado && enlacesVisibles.length > 0
              ? `<div class="epn-rail-sublinks">
                  ${enlacesVisibles
                    .map(
                      (l) =>
                        `<a href="${escaparHTML(l.ruta)}" class="epn-rail-sublink ${
                          window.location.pathname === l.ruta ? 'is-active' : ''
                        }">${escaparHTML(l.label)}</a>`
                    )
                    .join('')}
                </div>`
              : '';

          return `
            <div>
              <a href="${destino}"
                 class="epn-rail-link ${seleccionado ? 'is-active' : ''} ${!esActivo ? 'is-disabled' : ''}"
                 ${!esActivo ? 'onclick="return false;"' : ''}
                 title="Grupo ${mod.grupo}: ${escaparHTML(mod.nombre)} (${escaparHTML(mod.estado)})">
                <span class="epn-rail-icon">${mod.icono || '📦'}</span>
                <span class="epn-rail-label">G${mod.grupo} • ${escaparHTML(mod.nombreCorto || mod.nombre)}</span>
              </a>
              ${sublinksHTML}
            </div>
          `;
        })
        .join('');

      drawerList.innerHTML = `
        <a href="/" class="btn btn-secondary" style="width:100%;justify-content:flex-start;">
          🏛️ Ir al Portal Principal (7 Grupos)
        </a>
        ${modulos
          .map((mod) => {
            const esActivo = mod.estado === 'activo';
            const esError = mod.estado === 'error';
            const badgeClass = esActivo ? 'badge-ok' : esError ? 'badge-danger' : 'badge-muted';
            const badgeText = esActivo ? 'Activo' : esError ? 'Error' : 'Pendiente';
            const enlacesVisibles = filtrarEnlacesPorRol(mod.enlaces, rolesUsuario);

            const linksHTML =
              esActivo && enlacesVisibles.length > 0
                ? `<div class="drawer-mod-links">
                    ${enlacesVisibles
                      .map(
                        (l) =>
                          `<a href="${escaparHTML(l.ruta)}">→ ${escaparHTML(l.label)}</a>`
                      )
                      .join('')}
                  </div>`
                : '';

            return `
              <div class="drawer-mod-card">
                <div class="drawer-mod-head">
                  ${
                    esActivo
                      ? `<a href="${escaparHTML(mod.urlEntrada)}" class="drawer-mod-title">
                           <span>${mod.icono || '📦'}</span>
                           <span>G${mod.grupo} — ${escaparHTML(mod.nombreCorto || mod.nombre)}</span>
                         </a>`
                      : `<span class="drawer-mod-title" style="opacity:0.7;">
                           <span>${mod.icono || '📦'}</span>
                           <span>G${mod.grupo} — ${escaparHTML(mod.nombreCorto || mod.nombre)}</span>
                         </span>`
                  }
                  <span class="badge ${badgeClass}">${badgeText}</span>
                </div>
                <div style="font-size:0.78rem;color:var(--ink-muted);">
                  API: <code>${escaparHTML(mod.prefijo_api)}</code> • BD: <code>${escaparHTML(mod.esquema_bd)}</code>
                </div>
                ${linksHTML}
              </div>
            `;
          })
          .join('')}
      `;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montarShell);
  } else {
    montarShell();
  }
})();

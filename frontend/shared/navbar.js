/**
 * BARRA SUPERIOR INSTITUCIONAL Y GUARDIA DE SESIÓN COMPARTIDA (/shared/navbar.js)
 *
 * Cómo lo usa cualquier submódulo (1 sola línea en su HTML):
 *   <script src="/shared/navbar.js" data-modulo="Canchas y Espacios Deportivos"></script>
 *
 * Qué hace automáticamente:
 * 1. Verifica que exista sesión activa (JWT); si no existe, redirige al Login Principal (/login.html).
 * 2. Dibuja la barra institucional superior con el nombre del usuario, su rol,
 *    el botón "← Volver al Módulo Principal" (cuando estás dentro de un submódulo)
 *    y el botón "Cerrar sesión".
 * 3. Expone window.EPN_AUTH para que cualquier grupo consulte el usuario o haga fetch con JWT.
 */
(function () {
  const TOKEN_KEY = 'epn_token';
  const USER_KEY = 'epn_usuario';

  const scriptActual =
    document.currentScript || document.querySelector('script[src*="navbar.js"]');
  const nombreSubmodulo = scriptActual
    ? scriptActual.getAttribute('data-modulo')
    : null;
  const esPortalPrincipal = scriptActual
    ? scriptActual.getAttribute('data-portal') === 'true'
    : false;

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUsuario() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function cerrarSesion() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = '/login.html';
  }

  async function fetchAutenticado(url, opciones = {}) {
    const token = getToken();
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      opciones.headers || {},
      token ? { Authorization: `Bearer ${token}` } : {}
    );
    const resp = await fetch(url, Object.assign({}, opciones, { headers }));
    if (resp.status === 401) {
      cerrarSesion();
      throw new Error('Sesión expirada');
    }
    return resp;
  }

  // Exponer utilidades globales para los 7 grupos
  window.EPN_AUTH = {
    getToken,
    getUsuario,
    cerrarSesion,
    fetchAutenticado
  };

  // Guardia de sesión inmediata
  const token = getToken();
  const usuario = getUsuario();
  if (!token || !usuario) {
    window.location.replace('/login.html');
    return;
  }

  function renderizarNavbar() {
    if (document.getElementById('epn-shared-navbar')) return;

    const estilos = document.createElement('style');
    estilos.textContent = `
      .epn-navbar {
        background: var(--color-primario, #1F3A5F);
        color: #FFFFFF;
        border-bottom: 3px solid var(--color-dorado, #C59B27);
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
        position: sticky;
        top: 0;
        z-index: 1000;
      }
      .epn-navbar-inner {
        max-width: 1200px;
        margin: 0 auto;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
      }
      .epn-navbar-izq {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .epn-marca {
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 700;
        font-size: 1rem;
        color: #FFFFFF;
        text-decoration: none;
      }
      .epn-escudo {
        background: #FFFFFF;
        color: var(--color-primario, #1F3A5F);
        font-weight: 800;
        font-size: 0.8rem;
        padding: 4px 8px;
        border-radius: 6px;
        letter-spacing: 0.5px;
      }
      .epn-separador {
        opacity: 0.45;
      }
      .epn-submodulo-actual {
        background: rgba(255, 255, 255, 0.14);
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 500;
      }
      .epn-navbar-der {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .epn-btn-volver {
        background: #FFFFFF;
        color: var(--color-primario, #1F3A5F);
        text-decoration: none;
        font-weight: 700;
        font-size: 0.85rem;
        padding: 7px 13px;
        border-radius: 7px;
        transition: background 0.15s ease;
      }
      .epn-btn-volver:hover {
        background: #E2E8F0;
      }
      .epn-usuario-info {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.88rem;
      }
      .epn-rol-badge {
        background: var(--color-dorado, #C59B27);
        color: #1A202C;
        font-weight: 700;
        font-size: 0.72rem;
        padding: 2px 8px;
        border-radius: 999px;
        text-transform: uppercase;
      }
      .epn-btn-salir {
        background: rgba(255, 255, 255, 0.12);
        color: #FFFFFF;
        border: 1px solid rgba(255, 255, 255, 0.28);
        padding: 6px 12px;
        border-radius: 7px;
        font-size: 0.84rem;
        font-weight: 600;
        cursor: pointer;
      }
      .epn-btn-salir:hover {
        background: var(--color-secundario, #9E1B32);
        border-color: transparent;
      }
    `;
    document.head.appendChild(estilos);

    const nav = document.createElement('header');
    nav.id = 'epn-shared-navbar';
    nav.className = 'epn-navbar';

    const botonVolverHTML = esPortalPrincipal
      ? ''
      : `<a href="/" class="epn-btn-volver">← Volver al Módulo Principal</a>`;

    const etiquetaUbicacion = nombreSubmodulo
      ? `<span class="epn-separador">/</span><span class="epn-submodulo-actual">${nombreSubmodulo}</span>`
      : `<span class="epn-separador">/</span><span class="epn-submodulo-actual">Módulo Principal</span>`;

    nav.innerHTML = `
      <div class="epn-navbar-inner">
        <div class="epn-navbar-izq">
          <a href="/" class="epn-marca">
            <span class="epn-escudo">EPN</span>
            <span>Servicios Universitarios</span>
          </a>
          ${etiquetaUbicacion}
        </div>
        <div class="epn-navbar-der">
          ${botonVolverHTML}
          <div class="epn-usuario-info">
            <span>${usuario.nombre_completo}</span>
            <span class="epn-rol-badge">${usuario.rol}</span>
          </div>
          <button type="button" class="epn-btn-salir" id="epn-btn-cerrar-sesion">Cerrar sesión</button>
        </div>
      </div>
    `;

    document.body.prepend(nav);
    document
      .getElementById('epn-btn-cerrar-sesion')
      .addEventListener('click', cerrarSesion);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderizarNavbar);
  } else {
    renderizarNavbar();
  }
})();

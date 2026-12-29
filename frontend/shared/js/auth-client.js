/**
 * CLIENTE CENTRAL DE AUTENTICACIÓN Y PREFERENCIAS DE TEMA
 * Archivo oficial: /shared/js/auth-client.js (Contrato Sección 7.1)
 *
 * Expone `window.AuthClient`:
 *  - AuthClient.getToken() / AuthClient.getUser()
 *  - AuthClient.apiFetch(url, options)
 *  - AuthClient.requireRole(['ESTUDIANTE', ...])
 *  - AuthClient.logout()
 */
(function () {
  const TOKEN_KEY = 'sga_fis_token';
  const USER_KEY = 'sga_fis_user';
  const THEME_KEY = 'sga_fis_theme';
  const SCALE_KEY = 'sga_fis_font_scale';

  // Aplicar tema claro/oscuro y escala tipográfica sin parpadeo inicial
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  const savedScale = localStorage.getItem(SCALE_KEY) || '1';
  document.documentElement.setAttribute('data-theme', savedTheme);
  document.documentElement.style.setProperty('--font-scale', savedScale);

  function decodificarPayloadJWT(token) {
    try {
      const partes = String(token || '').split('.');
      if (partes.length !== 3) return null;
      const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(json);
    } catch (_e) {
      return null;
    }
  }

  function getToken() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const payload = decodificarPayloadJWT(token);
    if (payload && payload.exp && payload.exp * 1000 < Date.now()) {
      clearSession();
      return null;
    }
    return token;
  }

  function getUser() {
    if (!getToken()) return null;
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_e) {
      // Fallback a decodificación de JWT
    }
    const payload = decodificarPayloadJWT(localStorage.getItem(TOKEN_KEY));
    if (!payload) return null;
    return {
      id: Number(payload.sub ?? payload.id),
      correo: payload.correo,
      nombre: payload.nombre,
      nombre_completo: payload.nombre,
      roles: Array.isArray(payload.roles) ? payload.roles : [],
      permisos: payload.permisos || {}
    };
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function isAuthenticated() {
    return Boolean(getToken() && getUser());
  }

  function hasRole(...roles) {
    const user = getUser();
    if (!user || !Array.isArray(user.roles)) return false;
    const permitidos = roles.flat().map((r) => String(r).toUpperCase());
    return user.roles.some((r) => permitidos.includes(String(r).toUpperCase()));
  }

  function hasModulePermission(modulo, permiso) {
    const user = getUser();
    if (!user) return false;
    if (Array.isArray(user.roles) && user.roles.includes('ADMIN')) return true;
    const lista = user.permisos && user.permisos[modulo];
    return Array.isArray(lista) && lista.includes(permiso);
  }

  async function apiFetch(url, options = {}) {
    const token = getToken();
    const headers = new Headers(options.headers || {});

    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    let body = options.body;
    const esFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && body !== null && !esFormData) {
      if (typeof body === 'object' && !(body instanceof Blob) && !(body instanceof URLSearchParams)) {
        body = JSON.stringify(body);
      }
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
    }

    const response = await fetch(
      url,
      Object.assign({}, options, {
        headers,
        body
      })
    );

    if (response.status === 401) {
      clearSession();
      if (!window.location.pathname.endsWith('/login.html')) {
        window.location.replace('/login.html');
      }
    }

    return response;
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      window.location.replace('/login.html');
      return false;
    }
    return true;
  }

  function requireRole(...roles) {
    if (!requireAuth()) return false;
    if (hasRole(...roles)) return true;

    const listaTexto = roles.flat().join(', ');
    const contenedor = document.querySelector('main') || document.body;
    if (contenedor) {
      contenedor.innerHTML = `
        <section class="card" style="max-width:620px;margin:32px auto;">
          <div class="flash flash-error" style="margin-bottom:12px;">
            <strong>403 — Acceso denegado</strong>
          </div>
          <p style="margin-bottom:16px;color:var(--ink-muted);">
            Su perfil actual no cuenta con los roles requeridos (${listaTexto}) para acceder a esta vista.
          </p>
          <a href="/" class="btn btn-primary">← Volver al Portal Principal</a>
        </section>
      `;
    }
    return false;
  }

  async function logout() {
    const token = localStorage.getItem(TOKEN_KEY);
    clearSession();
    try {
      if (token) {
        await fetch('/api/v1/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (_e) {
      // Ignorar errores de red al cerrar sesión
    }
    window.location.replace('/login.html');
  }

  function setTheme(theme) {
    const limpio = theme === 'dark' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, limpio);
    document.documentElement.setAttribute('data-theme', limpio);
    return limpio;
  }

  function toggleTheme() {
    const actual = document.documentElement.getAttribute('data-theme') || 'light';
    return setTheme(actual === 'dark' ? 'light' : 'dark');
  }

  function setFontScale(scale) {
    const num = Math.min(1.2, Math.max(0.88, Number(scale) || 1));
    const valor = num.toFixed(2);
    localStorage.setItem(SCALE_KEY, valor);
    document.documentElement.style.setProperty('--font-scale', valor);
    return Number(valor);
  }

  window.AuthClient = {
    getToken,
    getUser,
    setSession,
    clearSession,
    isAuthenticated,
    hasRole,
    hasModulePermission,
    apiFetch,
    requireAuth,
    requireRole,
    logout,
    setTheme,
    toggleTheme,
    setFontScale
  };
})();

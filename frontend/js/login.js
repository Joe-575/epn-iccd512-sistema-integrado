(function () {
  if (window.AuthClient && window.AuthClient.isAuthenticated()) {
    window.location.replace('/');
    return;
  }

  const tabLogin = document.getElementById('tab-login');
  const tabRegistro = document.getElementById('tab-registro');
  const formLogin = document.getElementById('form-login');
  const formRegistro = document.getElementById('form-registro');
  const alerta = document.getElementById('mensaje-alerta');
  const btnTheme = document.getElementById('login-theme-btn');

  function actualizarBotonTema() {
    const actual = document.documentElement.getAttribute('data-theme') || 'light';
    btnTheme.textContent = actual === 'dark' ? '☀ Claro' : '🌙 Oscuro';
  }
  actualizarBotonTema();

  btnTheme.addEventListener('click', () => {
    window.AuthClient.toggleTheme();
    actualizarBotonTema();
  });

  document.getElementById('login-font-dec').addEventListener('click', () => {
    const actual = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--font-scale')) || 1;
    window.AuthClient.setFontScale(actual - 0.08);
  });
  document.getElementById('login-font-reset').addEventListener('click', () => {
    window.AuthClient.setFontScale(1);
  });
  document.getElementById('login-font-inc').addEventListener('click', () => {
    const actual = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--font-scale')) || 1;
    window.AuthClient.setFontScale(actual + 0.08);
  });

  function mostrarAlerta(texto, tipo = 'error') {
    alerta.textContent = texto;
    alerta.className = `flash ${tipo === 'ok' ? 'flash-ok' : 'flash-error'}`;
  }

  function ocultarAlerta() {
    alerta.className = 'flash hidden';
  }

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('is-active');
    tabRegistro.classList.remove('is-active');
    formLogin.classList.remove('hidden');
    formRegistro.classList.add('hidden');
    ocultarAlerta();
  });

  tabRegistro.addEventListener('click', () => {
    tabRegistro.classList.add('is-active');
    tabLogin.classList.remove('is-active');
    formRegistro.classList.remove('hidden');
    formLogin.classList.add('hidden');
    ocultarAlerta();
  });

  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarAlerta();
    const correo = document.getElementById('login-correo').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const resp = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, password })
      });
      const body = await resp.json();
      if (!resp.ok || !body.token) {
        mostrarAlerta(body.error || 'No se pudo iniciar sesión.');
        return;
      }
      window.AuthClient.setSession(body.token, body.user);
      window.location.href = '/';
    } catch (_err) {
      mostrarAlerta('Error de conexión con el servidor Hub.');
    }
  });

  formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarAlerta();
    const nombre_completo = document.getElementById('reg-nombre').value.trim();
    const correo = document.getElementById('reg-correo').value.trim();
    const password = document.getElementById('reg-password').value;

    try {
      const resp = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre_completo, correo, password })
      });
      const body = await resp.json();
      if (!resp.ok || !body.token) {
        mostrarAlerta(body.error || 'No se pudo completar el registro.');
        return;
      }
      window.AuthClient.setSession(body.token, body.user);
      window.location.href = '/';
    } catch (_err) {
      mostrarAlerta('Error de conexión con el servidor Hub.');
    }
  });

  const credencialesDemo = {
    estudiante: { correo: 'estudiante@epn.edu.ec', pass: 'Estu123*' },
    docente:    { correo: 'docente@epn.edu.ec',    pass: 'Docente123*' },
    gestor:     { correo: 'gestor@epn.edu.ec',     pass: 'Gestor123*' },
    admin:      { correo: 'admin@epn.edu.ec',      pass: 'Admin123*' }
  };

  document.querySelectorAll('[data-demo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const perfil = credencialesDemo[btn.getAttribute('data-demo')];
      if (!perfil) return;
      tabLogin.click();
      document.getElementById('login-correo').value = perfil.correo;
      document.getElementById('login-password').value = perfil.pass;
    });
  });
})();

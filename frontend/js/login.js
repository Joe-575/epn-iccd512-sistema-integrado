(function () {
  // Si ya tiene sesión activa, enviar directo al Módulo Principal
  if (localStorage.getItem('epn_token') && localStorage.getItem('epn_usuario')) {
    window.location.replace('/');
    return;
  }

  const tabLogin = document.getElementById('tab-login');
  const tabRegistro = document.getElementById('tab-registro');
  const formLogin = document.getElementById('form-login');
  const formRegistro = document.getElementById('form-registro');
  const alerta = document.getElementById('mensaje-alerta');

  function mostrarAlerta(texto, tipo = 'error') {
    alerta.textContent = texto;
    alerta.className = `alerta-epn ${tipo === 'exito' ? 'alerta-epn-exito' : 'alerta-epn-error'}`;
  }

  function ocultarAlerta() {
    alerta.className = 'alerta-epn oculto';
  }

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('activo');
    tabRegistro.classList.remove('activo');
    formLogin.classList.remove('oculto');
    formRegistro.classList.add('oculto');
    ocultarAlerta();
  });

  tabRegistro.addEventListener('click', () => {
    tabRegistro.classList.add('activo');
    tabLogin.classList.remove('activo');
    formRegistro.classList.remove('oculto');
    formLogin.classList.add('oculto');
    ocultarAlerta();
  });

  function guardarSesionYEntrar(data) {
    localStorage.setItem('epn_token', data.token);
    localStorage.setItem('epn_usuario', JSON.stringify(data.usuario));
    window.location.href = '/';
  }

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
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        mostrarAlerta(data.mensaje || 'No se pudo iniciar sesión.');
        return;
      }
      guardarSesionYEntrar(data);
    } catch (_err) {
      mostrarAlerta('Error de conexión con el servidor principal.');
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
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        mostrarAlerta(data.mensaje || 'No se pudo registrar la cuenta.');
        return;
      }
      guardarSesionYEntrar(data);
    } catch (_err) {
      mostrarAlerta('Error de conexión con el servidor principal.');
    }
  });

  // Botones de autocompletado rápido para pruebas locales
  document.getElementById('btn-demo-estu').addEventListener('click', () => {
    tabLogin.click();
    document.getElementById('login-correo').value = 'estudiante@epn.edu.ec';
    document.getElementById('login-password').value = 'Estu123*';
  });

  document.getElementById('btn-demo-admin').addEventListener('click', () => {
    tabLogin.click();
    document.getElementById('login-correo').value = 'admin@epn.edu.ec';
    document.getElementById('login-password').value = 'Admin123*';
  });
})();

(async function () {
  const usuario = window.EPN_AUTH ? window.EPN_AUTH.getUsuario() : null;
  if (!usuario) return;

  const saludo = document.getElementById('saludo-usuario');
  saludo.textContent = `Hola, ${usuario.nombre_completo}`;

  const contenedor = document.getElementById('contenedor-modulos');

  try {
    const resp = await window.EPN_AUTH.fetchAutenticado('/api/v1/sistema/modulos');
    const data = await resp.json();

    if (!data.ok) {
      contenedor.innerHTML = `<div class="alerta-epn alerta-epn-error">${data.mensaje}</div>`;
      return;
    }

    const activos = data.modulos.filter((m) => m.estado === 'activo').length;
    document.getElementById('kpi-activos').textContent = activos;
    document.getElementById('kpi-total').textContent = data.modulos.length;

    contenedor.innerHTML = data.modulos
      .map((mod) => {
        const esActivo = mod.estado === 'activo';
        const esError = mod.estado === 'error';

        const pillClase = esActivo
          ? 'estado-activo'
          : esError
          ? 'estado-error'
          : 'estado-pendiente';

        const pillTexto = esActivo
          ? '● Disponible'
          : esError
          ? '⚠ Fusible: Error'
          : '○ Pendiente de enchufar';

        const botonAccion = esActivo
          ? `<a href="${mod.urlEntrada}" class="btn-epn btn-epn-primario" style="width:100%;">Ingresar al Subsistema →</a>`
          : `<button type="button" class="btn-epn btn-epn-secundario" style="width:100%;" disabled>
               ${esError ? 'Aislado por error en el grupo' : 'Aún no vinculado en /submodulos'}
             </button>`;

        return `
          <article class="tarjeta-epn card-modulo ${esActivo ? 'es-activo' : ''}">
            <div>
              <div class="card-top">
                <div class="icono-modulo">${mod.icono}</div>
                <span class="estado-pill ${pillClase}">${pillTexto}</span>
              </div>
              <div class="etiqueta-grupo">Grupo ${mod.grupo} • Esquema: ${mod.esquema_bd}</div>
              <h2>${mod.nombre}</h2>
              <p>${mod.descripcion}</p>
            </div>
            <div>
              <div class="detalle-tecnico">
                <strong>Estado:</strong> ${mod.detalleEstado}
              </div>
              ${botonAccion}
            </div>
          </article>
        `;
      })
      .join('');
  } catch (err) {
    contenedor.innerHTML = `<div class="alerta-epn alerta-epn-error">No se pudo cargar el catálogo de módulos: ${err.message}</div>`;
  }
})();

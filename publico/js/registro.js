// Página registro.html: crear una cuenta

// ---------- VARIABLES ----------

const formulario = document.getElementById('form-registro');
const boton = formulario.querySelector('button[type="submit"]');

// ---------- FUNCIONES ----------

async function registrar(evento) {
  // Evita que el formulario recargue la página
  evento.preventDefault();
  mostrarError('');

  const clave = formulario.elements.clave.value;
  if (clave !== formulario.elements.clave2.value) {
    mostrarError('Las contraseñas no son iguales');
    return;
  }

  boton.disabled = true;
  try {
    // El servidor deja la sesión ya iniciada
    await pedir('/api/registro', 'POST', {
      nombre: formulario.elements.nombre.value.trim(),
      email: formulario.elements.email.value.trim(),
      clave: clave
    });
    window.location.href = 'dashboard.html';
  } catch (error) {
    mostrarError(error.message);
    boton.disabled = false;
  }
}

// ---------- MAIN ----------

formulario.addEventListener('submit', registrar);

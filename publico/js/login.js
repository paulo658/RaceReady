// Página login.html: iniciar sesión

// ---------- VARIABLES ----------

const formulario = document.getElementById('form-login');
const boton = formulario.querySelector('button[type="submit"]');

// ---------- FUNCIONES ----------

async function entrar(evento) {
  // Evita que el formulario recargue la página
  evento.preventDefault();
  mostrarError('');
  boton.disabled = true;

  try {
    await pedir('/api/login', 'POST', {
      email: formulario.email.value.trim(),
      clave: formulario.clave.value
    });
    window.location.href = 'dashboard.html';
  } catch (error) {
    mostrarError(error.message);
    boton.disabled = false;
  }
}

// ---------- MAIN ----------

formulario.addEventListener('submit', entrar);

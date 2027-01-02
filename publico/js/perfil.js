// Página perfil.html: ver y cambiar el perfil, cerrar sesión y borrar la cuenta

// ---------- VARIABLES ----------

const formPerfil = document.getElementById('form-perfil');
const formBorrar = document.getElementById('form-borrar');
const botonGuardar = document.getElementById('boton-guardar-perfil');
const botonCerrar = document.getElementById('boton-cerrar-sesion');
const botonBorrar = document.getElementById('boton-confirmar-borrar');

// ---------- FUNCIONES ----------

// Pone los datos del usuario en la página
function mostrarPerfil(usuario) {
  document.getElementById('avatar-perfil').textContent = usuario.nombre.charAt(0).toUpperCase();
  document.getElementById('nombre-perfil').textContent = usuario.nombre;
  formPerfil.elements.nombre.value = usuario.nombre;
  formPerfil.elements.nivel.value = usuario.nivel;
}

async function cargarPerfil() {
  // No se puede guardar hasta que lleguen los datos
  botonGuardar.disabled = true;
  try {
    mostrarPerfil(await pedir('/api/yo'));
    botonGuardar.disabled = false;
  } catch (error) {
    mostrarError(error.message, 'error-perfil');
  }
}

async function guardarPerfil(evento) {
  // Evita que el formulario recargue la página
  evento.preventDefault();
  mostrarError('', 'error-perfil');
  botonGuardar.disabled = true;
  botonGuardar.textContent = 'Guardando...';

  try {
    const usuario = await pedir('/api/yo', 'PUT', {
      nombre: formPerfil.elements.nombre.value.trim(),
      nivel: formPerfil.elements.nivel.value
    });
    mostrarPerfil(usuario);
    botonGuardar.textContent = 'Cambios guardados';
  } catch (error) {
    mostrarError(error.message, 'error-perfil');
    botonGuardar.textContent = 'Guardar cambios';
  }
  botonGuardar.disabled = false;
}

// Al cambiar algo, el botón vuelve a su texto normal
function restaurarBoton() {
  botonGuardar.textContent = 'Guardar cambios';
}

async function salir() {
  mostrarError('', 'error-perfil');
  botonCerrar.disabled = true;
  try {
    await pedir('/api/logout', 'POST');
    window.location.href = 'login.html';
  } catch (error) {
    mostrarError(error.message, 'error-perfil');
    botonCerrar.disabled = false;
  }
}

async function borrarCuenta(evento) {
  evento.preventDefault();
  mostrarError('', 'error-borrar');
  botonBorrar.disabled = true;
  try {
    await pedir('/api/yo', 'DELETE', { clave: formBorrar.elements.clave.value });
    window.location.href = 'login.html';
  } catch (error) {
    mostrarError(error.message, 'error-borrar');
    botonBorrar.disabled = false;
  }
}

// ---------- MAIN ----------

formPerfil.addEventListener('submit', guardarPerfil);
formPerfil.addEventListener('input', restaurarBoton);
botonCerrar.addEventListener('click', salir);
formBorrar.addEventListener('submit', borrarCuenta);
cargarPerfil();

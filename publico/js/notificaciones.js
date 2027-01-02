// Página notificaciones.html: elegir los avisos

// ---------- VARIABLES ----------

const formulario = document.getElementById('form-avisos');
const interruptores = formulario.querySelectorAll('.interruptor');
const boton = document.getElementById('boton-guardar-avisos');

// Últimos avisos que ha devuelto el servidor
let avisosGuardados = null;

// ---------- FUNCIONES ----------

// El name de cada interruptor es el nombre del aviso en la API
function mostrarAvisos(avisos) {
  for (const interruptor of interruptores) {
    interruptor.checked = avisos[interruptor.name];
  }
}

function leerAvisos() {
  const avisos = {};
  for (const interruptor of interruptores) {
    avisos[interruptor.name] = interruptor.checked;
  }
  return avisos;
}

// Bloquea la página mientras se carga o se guarda
function bloquear(bloqueado) {
  for (const interruptor of interruptores) {
    interruptor.disabled = bloqueado;
  }
  boton.disabled = bloqueado;
}

async function cargarAvisos() {
  // No se puede cambiar nada hasta que lleguen los datos
  bloquear(true);
  try {
    avisosGuardados = await pedir('/api/avisos');
    mostrarAvisos(avisosGuardados);
    bloquear(false);
  } catch (error) {
    mostrarError(error.message);
  }
}

async function guardarAvisos() {
  mostrarError('');
  const avisos = leerAvisos();
  bloquear(true);
  boton.textContent = 'Guardando...';

  try {
    avisosGuardados = await pedir('/api/avisos', 'PUT', avisos);
    boton.textContent = 'Cambios guardados';
  } catch (error) {
    mostrarError(error.message);
    boton.textContent = 'Guardar cambios';
  }

  // Si ha fallado, los interruptores vuelven a como estaban
  mostrarAvisos(avisosGuardados);
  bloquear(false);
}

// El botón también guarda, sin recargar la página
function enviarFormulario(evento) {
  evento.preventDefault();
  guardarAvisos();
}

// ---------- MAIN ----------

formulario.addEventListener('change', guardarAvisos);
formulario.addEventListener('submit', enviarFormulario);
cargarAvisos();

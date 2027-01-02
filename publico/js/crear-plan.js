// Página para crear un plan de entrenamiento

// ---------- VARIABLES ----------

const formulario = document.getElementById('form-crear-plan');
const campoNombre = document.getElementById('nombre');
const campoObjetivo = document.getElementById('objetivo');
const campoSemanas = document.getElementById('semanas');
const botonGuardar = document.getElementById('boton-guardar-plan');

// ---------- FUNCIONES ----------

function leerFormulario() {
  return {
    nombre: campoNombre.value.trim(),
    objetivo: campoObjetivo.value,
    semanas: Number(campoSemanas.value)
  };
}

// Crea el plan y vuelve al plan semanal
async function guardar(evento) {
  evento.preventDefault();
  mostrarError('');
  botonGuardar.disabled = true; // evita crear dos planes con un doble clic
  try {
    await pedir('/api/planes', 'POST', leerFormulario());
    window.location.href = 'plan.html';
  } catch (error) {
    mostrarError(error.message);
    botonGuardar.disabled = false;
  }
}

function main() {
  formulario.addEventListener('submit', guardar);
}

// ---------- MAIN ----------

main();

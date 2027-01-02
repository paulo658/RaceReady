// Página para añadir una competición

// ---------- VARIABLES ----------

const formulario = document.getElementById('form-competicion');
const campoTipo = document.getElementById('tipo');
const campoNombre = document.getElementById('nombre');
const campoFecha = document.getElementById('fecha');
const campoCategoria = document.getElementById('categoria');
const campoObjetivo = document.getElementById('objetivo');
const botonGuardar = document.getElementById('boton-guardar-competicion');

// ---------- FUNCIONES ----------

// Fecha de hoy como AAAA-MM-DD, que es el formato del campo de fecha
function fechaHoy() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function leerFormulario() {
  return {
    tipo: campoTipo.value,
    nombre: campoNombre.value.trim(),
    fecha: campoFecha.value,
    categoria: campoCategoria.value,
    objetivo: campoObjetivo.value
  };
}

// Crea la competición y vuelve a la lista
async function guardar(evento) {
  evento.preventDefault();
  mostrarError('');
  botonGuardar.disabled = true; // evita crear dos competiciones con un doble clic
  try {
    await pedir('/api/competiciones', 'POST', leerFormulario());
    window.location.href = 'competiciones.html';
  } catch (error) {
    mostrarError(error.message);
    botonGuardar.disabled = false;
  }
}

function main() {
  campoFecha.min = fechaHoy(); // el calendario no deja elegir días pasados
  formulario.addEventListener('submit', guardar);
}

// ---------- MAIN ----------

main();

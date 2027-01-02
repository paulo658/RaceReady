// Página para modificar un ejercicio del plan

// ---------- VARIABLES ----------

const DESCANSO = 'Descanso';

const formulario = document.getElementById('form-modificar');
const listaEjercicios = document.getElementById('ejercicio_id');
const campoSeries = document.getElementById('series');
const campoCantidad = document.getElementById('cantidad');
const campoPeso = document.getElementById('peso_kg');
const listaDias = document.getElementById('dia');
const botonGuardar = document.getElementById('boton-guardar-ejercicio');

// ---------- FUNCIONES ----------

// Lee ?id= de la dirección: es el ejercicio del plan que se va a cambiar
function leerId() {
  return Number(new URLSearchParams(window.location.search).get('id'));
}

// Busca el ejercicio en los 7 días. Devuelve también su día, o null si no está
function buscarEjercicio(plan, id) {
  for (const sesion of plan.sesiones) {
    const ejercicio = sesion.ejercicios.find((uno) => uno.id === id);
    if (ejercicio) return { ...ejercicio, dia: sesion.dia };
  }
  return null;
}

// Rellena la lista con un grupo por categoría
function pintarEjercicios(ejercicios) {
  const grupos = {};
  for (const ejercicio of ejercicios) {
    if (!grupos[ejercicio.categoria]) {
      const grupo = document.createElement('optgroup');
      grupo.label = ejercicio.categoria;
      grupos[ejercicio.categoria] = grupo;
      listaEjercicios.append(grupo);
    }
    grupos[ejercicio.categoria].append(new Option(ejercicio.nombre, ejercicio.id));
  }
}

// A un día de descanso no se puede mover, así que no se deja elegir
function bloquearDescansos(sesiones) {
  for (const sesion of sesiones) {
    if (sesion.tipo === DESCANSO) {
      listaDias.querySelector(`option[value="${sesion.dia}"]`).disabled = true;
    }
  }
}

// Pone en el formulario los datos actuales
function rellenarFormulario(ejercicio) {
  listaEjercicios.value = ejercicio.ejercicio_id;
  campoSeries.value = ejercicio.series;
  campoCantidad.value = ejercicio.cantidad;
  campoPeso.value = ejercicio.peso_kg === null ? '' : ejercicio.peso_kg;
  listaDias.value = ejercicio.dia;
}

// El peso vacío se envía como null
function leerFormulario() {
  return {
    ejercicio_id: Number(listaEjercicios.value),
    series: Number(campoSeries.value),
    cantidad: campoCantidad.value.trim(),
    peso_kg: campoPeso.value === '' ? null : Number(campoPeso.value),
    dia: Number(listaDias.value)
  };
}

// Guarda los cambios y vuelve al día en el que queda el ejercicio
async function guardar(evento) {
  evento.preventDefault();
  mostrarError('');
  botonGuardar.disabled = true;
  try {
    const datos = leerFormulario();
    await pedir(`/api/sesion-ejercicios/${leerId()}`, 'PUT', datos);
    window.location.href = `entrenamiento.html?dia=${datos.dia}`;
  } catch (error) {
    mostrarError(error.message);
    botonGuardar.disabled = false;
  }
}

async function main() {
  // No se puede guardar hasta que estén cargados los datos
  botonGuardar.disabled = true;
  formulario.addEventListener('submit', guardar);
  try {
    const [plan, ejercicios] = await Promise.all([pedir('/api/plan'), pedir('/api/ejercicios')]);
    if (!plan) throw new Error('Todavía no tienes plan');

    const ejercicio = buscarEjercicio(plan, leerId());
    if (!ejercicio) throw new Error('No se ha encontrado ese ejercicio en tu plan');

    pintarEjercicios(ejercicios);
    bloquearDescansos(plan.sesiones);
    rellenarFormulario(ejercicio);
    botonGuardar.disabled = false;
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

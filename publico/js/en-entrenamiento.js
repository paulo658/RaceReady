// Página del cronómetro: enseña los ejercicios del día y guarda el entrenamiento al finalizar

// ---------- VARIABLES ----------

const HORA_APERTURA = Date.now(); // el cronómetro empieza al abrir la página
const MAXIMO_SEGUNDOS = 21600; // 6 horas, igual que en el servidor
const DESCANSO = 'Descanso';

const cronometro = document.getElementById('cronometro');
const zonaCronometro = document.getElementById('zona-cronometro');
const listaEjercicios = document.getElementById('lista-ejercicios');
const mensaje = document.getElementById('mensaje');
const botonFinalizar = document.getElementById('boton-finalizar');
const botonCrearPlan = document.getElementById('boton-crear-plan');

let sesionActual = null;
let horaInicio = HORA_APERTURA;

// ---------- OBJETOS ----------

// Cómo se escribe cada medida en la página
const UNIDADES = {
  repeticiones: 'repeticiones',
  metros: 'metros',
  calorias: 'calorías',
  segundos: 'segundos'
};

// ---------- FUNCIONES ----------

// Lee ?dia= de la dirección. Si no viene o no es válido, usa el día de hoy
function leerDia() {
  const dia = Number(new URLSearchParams(window.location.search).get('dia'));
  return Number.isInteger(dia) && dia >= 1 && dia <= 7 ? dia : diaHoy();
}

// Cada sesión guarda su propia hora de inicio
function claveInicio() {
  return `inicio-entrenamiento-${sesionActual.id}`;
}

// Recupera la hora guardada. Si no hay, no es válida o pasó hace más de 6 horas, empieza de nuevo
function prepararInicio() {
  const guardada = Number(sessionStorage.getItem(claveInicio()));
  const pasado = Date.now() - guardada;
  const sirve = guardada > 0 && pasado >= 0 && pasado <= MAXIMO_SEGUNDOS * 1000;

  horaInicio = sirve ? guardada : HORA_APERTURA;
  sessionStorage.setItem(claveInicio(), String(horaInicio));
}

// Se calcula con la hora de inicio, así no se retrasa si el móvil se bloquea
function segundosPasados() {
  return Math.max(0, Math.floor((Date.now() - horaInicio) / 1000));
}

// 3725 pasa a '01:02:05'
function formatoReloj(segundos) {
  const partes = [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, segundos % 60];
  return partes.map((parte) => String(parte).padStart(2, '0')).join(':');
}

function pintarCronometro() {
  cronometro.textContent = formatoReloj(segundosPasados());
}

// Crea una etiqueta con su clase y su texto
function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Crea la tarjeta de un ejercicio. Al tocarla se marca la casilla
function crearTarjeta(ejercicio) {
  const tarjeta = crearElemento('label', 'tarjeta fila');
  const textos = crearElemento('span');
  const casilla = crearElemento('input', 'casilla');
  let series = `${ejercicio.series} x ${ejercicio.cantidad} ${UNIDADES[ejercicio.medida]}`;
  if (ejercicio.peso_kg !== null) series += ` · ${ejercicio.peso_kg.toLocaleString('es-ES')} kg`;

  textos.append(
    crearElemento('strong', '', ejercicio.nombre),
    document.createElement('br'),
    crearElemento('span', 'detalle', series)
  );
  if (ejercicio.nota) {
    textos.append(document.createElement('br'), crearElemento('span', 'detalle', ejercicio.nota));
  }

  casilla.type = 'checkbox';
  casilla.id = `hecho-ejercicio-${ejercicio.id}`;
  tarjeta.htmlFor = casilla.id;
  tarjeta.append(textos, casilla);
  return tarjeta;
}

// Enseña los ejercicios y pone en marcha el cronómetro
function empezar() {
  prepararInicio();
  pintarCronometro();
  setInterval(pintarCronometro, 1000);

  listaEjercicios.replaceChildren(...sesionActual.ejercicios.map(crearTarjeta));
  if (sesionActual.ejercicios.length === 0) mensaje.textContent = 'Este día no tiene ejercicios';

  zonaCronometro.classList.remove('oculto');
  botonFinalizar.classList.remove('oculto');
  botonFinalizar.addEventListener('click', finalizar);
}

// Pide confirmación, guarda el entrenamiento y lleva al historial
async function finalizar() {
  const segundos = Math.max(1, segundosPasados()); // el tiempo es el del momento de pulsar
  if (!window.confirm('¿Quieres finalizar el entrenamiento?')) return;

  mostrarError('');
  botonFinalizar.disabled = true; // para no guardarlo dos veces
  try {
    await pedir('/api/entrenamientos', 'POST', { sesion_id: sesionActual.id, segundos });
    sessionStorage.removeItem(claveInicio());
    window.location.href = 'historial.html';
  } catch (error) {
    mostrarError(error.message);
    botonFinalizar.disabled = false;
  }
}

async function main() {
  const dia = leerDia();
  document.getElementById('enlace-volver').href = `entrenamiento.html?dia=${dia}`;

  try {
    const plan = await pedir('/api/plan');
    if (!plan) {
      mensaje.textContent = 'Todavía no tienes plan';
      botonCrearPlan.classList.remove('oculto');
      return;
    }

    sesionActual = plan.sesiones.find((una) => una.dia === dia);
    if (!sesionActual) throw new Error('No se ha encontrado el entrenamiento de ese día');
    if (sesionActual.tipo === DESCANSO) {
      mensaje.textContent = 'Este día es de descanso';
      return;
    }
    empezar();
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

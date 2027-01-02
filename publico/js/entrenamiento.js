// Página del entrenamiento de un día: enseña la sesión y sus ejercicios

// ---------- VARIABLES ----------

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DESCANSO = 'Descanso';

const listaDias = document.getElementById('lista-dias');
const tarjetaSesion = document.getElementById('tarjeta-sesion');
const listaEjercicios = document.getElementById('lista-ejercicios');
const botonIniciar = document.getElementById('boton-iniciar');
const sinPlan = document.getElementById('sin-plan');
const botonCrearPlan = document.getElementById('boton-crear-plan');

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

// Crea una etiqueta con su clase y su texto
function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Marca el día elegido en la fila L M X J V S D
function marcarDia(dia) {
  const enlace = document.getElementById(`dia-${dia}`);
  enlace.classList.add('actual');
  enlace.setAttribute('aria-current', 'page');
}

function textoPeso(peso) {
  return peso === null ? 'Sin peso' : `${peso.toLocaleString('es-ES')} kg`;
}

// Crea la tarjeta de un ejercicio con su enlace para modificarlo
function crearTarjeta(ejercicio, dia) {
  const tarjeta = crearElemento('article', 'tarjeta fila');
  const textos = crearElemento('div');
  const series = `${ejercicio.series} x ${ejercicio.cantidad} ${UNIDADES[ejercicio.medida]}`;

  textos.append(
    crearElemento('h2', 'subtitulo', ejercicio.nombre),
    crearElemento('p', '', series),
    crearElemento('p', 'detalle', textoPeso(ejercicio.peso_kg))
  );
  if (ejercicio.nota) textos.append(crearElemento('p', 'detalle', ejercicio.nota));

  const enlace = crearElemento('a', 'enlace enlace-pequeno', 'Modificar');
  enlace.href = `modificar-entrenamiento.html?dia=${dia}&id=${ejercicio.id}`;
  enlace.setAttribute('aria-label', `Modificar ${ejercicio.nombre}`);

  tarjeta.append(textos, enlace);
  return tarjeta;
}

// Enseña la sesión. En Descanso no hay minutos ni botón de iniciar
function pintarSesion(sesion) {
  const esDescanso = sesion.tipo === DESCANSO;
  const nombreDia = DIAS[sesion.dia - 1];

  document.getElementById('sesion-tipo').textContent = sesion.tipo;
  document.getElementById('sesion-detalle').textContent =
    esDescanso ? nombreDia : `${nombreDia} · ${sesion.minutos} min`;
  tarjetaSesion.classList.remove('oculto');
  if (esDescanso) return;

  if (sesion.ejercicios.length === 0) {
    listaEjercicios.replaceChildren(crearElemento('p', 'mensaje', 'Este día no tiene ejercicios'));
  } else {
    listaEjercicios.replaceChildren(
      ...sesion.ejercicios.map((ejercicio) => crearTarjeta(ejercicio, sesion.dia))
    );
  }
  botonIniciar.href = `en-entrenamiento.html?dia=${sesion.dia}`;
  botonIniciar.classList.remove('oculto');
}

function pintarSinPlan() {
  sinPlan.classList.remove('oculto');
  botonCrearPlan.classList.remove('oculto');
}

async function main() {
  const dia = leerDia();
  try {
    const plan = await pedir('/api/plan');
    if (!plan) {
      pintarSinPlan();
      return;
    }

    marcarDia(dia);
    listaDias.classList.remove('oculto');
    const sesion = plan.sesiones.find((una) => una.dia === dia);
    if (!sesion) throw new Error('No se ha encontrado el entrenamiento de ese día');
    pintarSesion(sesion);
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

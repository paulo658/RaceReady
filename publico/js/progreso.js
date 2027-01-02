// Progreso: gráfica con los tiempos de 1000 metros

// ---------- VARIABLES ----------

const METROS = 1000;
const NOMBRES = ['SkiErg', 'Remo', 'Carrera'];

// Medidas y colores de la gráfica
const ESPACIO_SVG = 'http://www.w3.org/2000/svg';
const ANCHO = 320;
const ALTO = 180;
const IZQUIERDA = 80;
const DERECHA = 275;
const ARRIBA = 20;
const ABAJO = 140;
const MARGEN_SEGUNDOS = 5; // espacio por encima y por debajo de la línea
const TURQUESA = '#2ec4b6';
const GRIS = '#b5b5b5';

const selectEjercicio = document.getElementById('ejercicio');
const selectPeriodo = document.getElementById('periodo');
const grafica = document.getElementById('grafica');
const mensaje = document.getElementById('mensaje');

let ultimaPeticion = 0;

// ---------- FUNCIONES ----------

// 245 pasa a "04:05"
function formatoTiempo(total) {
  const minutos = String(Math.floor(total / 60)).padStart(2, '0');
  const segundos = String(total % 60).padStart(2, '0');
  return `${minutos}:${segundos}`;
}

// La fecha llega como "2027-04-18 10:30:00"
function fechaDeMarca(marca) {
  return fechaBonita(marca.fecha.slice(0, 10));
}

// Crea un elemento SVG con sus atributos y, si hace falta, un texto
function crearSvg(etiqueta, atributos, texto) {
  const elemento = document.createElementNS(ESPACIO_SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    elemento.setAttribute(nombre, valor);
  }
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

// Posición horizontal. Si solo hay una marca, va en el centro
function calcularX(indice, total) {
  if (total === 1) return (IZQUIERDA + DERECHA) / 2;
  return IZQUIERDA + (DERECHA - IZQUIERDA) * indice / (total - 1);
}

// Posición vertical: los tiempos más altos van arriba
function calcularY(segundos, minimo, maximo) {
  return ABAJO - (ABAJO - ARRIBA) * (segundos - minimo) / (maximo - minimo);
}

// Líneas de fondo con su tiempo a la izquierda
function dibujarTiempos(svg, minimo, maximo) {
  const medio = Math.round((minimo + maximo) / 2);
  for (const segundos of [maximo, medio, minimo]) {
    const y = calcularY(segundos, minimo, maximo);
    svg.append(
      crearSvg('line', {
        x1: 48, y1: y, x2: 310, y2: y, stroke: GRIS, 'stroke-width': 1, opacity: 0.3
      }),
      crearSvg('text', { x: 4, y: y + 4, fill: GRIS, 'font-size': 12 }, formatoTiempo(segundos))
    );
  }
}

// Solo la primera fecha, la última y la del centro, para que no se pisen
function dibujarFechas(svg, marcas) {
  const ultimo = marcas.length - 1;
  marcas.forEach((marca, indice) => {
    if (indice !== 0 && indice !== ultimo && indice !== ultimo / 2) return;
    svg.append(crearSvg('text', {
      x: calcularX(indice, marcas.length),
      y: 168,
      fill: GRIS,
      'font-size': 12,
      'text-anchor': 'middle'
    }, fechaDeMarca(marca)));
  });
}

function dibujarLinea(svg, puntos) {
  // Con un solo punto no hay línea
  if (puntos.length > 1) {
    svg.append(crearSvg('polyline', {
      points: puntos.map((punto) => `${punto.x},${punto.y}`).join(' '),
      fill: 'none',
      stroke: TURQUESA,
      'stroke-width': 3,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }));
  }
  for (const punto of puntos) {
    svg.append(crearSvg('circle', { cx: punto.x, cy: punto.y, r: 4, fill: TURQUESA }));
  }
}

// Texto para los lectores de pantalla
function describirGrafica(marcas) {
  const lista = marcas.map((marca) => `${fechaDeMarca(marca)}, ${formatoTiempo(marca.segundos)}`);
  return `Gráfica de tiempos: ${lista.join('; ')}`;
}

function dibujarGrafica(marcas) {
  const tiempos = marcas.map((marca) => marca.segundos);
  const minimo = Math.max(0, Math.min(...tiempos) - MARGEN_SEGUNDOS);
  const maximo = Math.max(...tiempos) + MARGEN_SEGUNDOS;
  const puntos = tiempos.map((segundos, indice) => ({
    x: calcularX(indice, tiempos.length),
    y: calcularY(segundos, minimo, maximo)
  }));

  const svg = crearSvg('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`,
    width: '100%',
    role: 'img',
    'aria-label': describirGrafica(marcas)
  });
  dibujarTiempos(svg, minimo, maximo);
  dibujarFechas(svg, marcas);
  dibujarLinea(svg, puntos);

  grafica.replaceChildren(svg);
  grafica.classList.remove('oculto');
}

// Quita la gráfica y escribe un texto
function mostrarMensaje(texto) {
  grafica.replaceChildren();
  grafica.classList.add('oculto');
  mensaje.textContent = texto;
}

function mostrarSinMarcas() {
  mostrarMensaje('No tienes tiempos de este ejercicio en este periodo. ');
  const enlace = document.createElement('a');
  enlace.className = 'enlace';
  enlace.href = 'prueba-nivel.html';
  enlace.textContent = 'Hacer la prueba de nivel';
  mensaje.append(enlace);
}

// El valor de cada opción es el id del ejercicio
function rellenarEjercicios(ejercicios) {
  selectEjercicio.replaceChildren();
  for (const nombre of NOMBRES) {
    const ejercicio = ejercicios.find((uno) => uno.nombre === nombre);
    if (!ejercicio) throw new Error(`No se ha encontrado el ejercicio ${nombre}`);
    const opcion = document.createElement('option');
    opcion.value = ejercicio.id;
    opcion.textContent = nombre;
    selectEjercicio.append(opcion);
  }
}

async function actualizarGrafica() {
  // Si se cambia el select muy rápido, solo vale la última petición
  ultimaPeticion++;
  const peticion = ultimaPeticion;
  try {
    const filtros = new URLSearchParams({
      ejercicio_id: selectEjercicio.value,
      meses: selectPeriodo.value
    });
    const todas = await pedir(`/api/marcas?${filtros}`);
    if (peticion !== ultimaPeticion) return;

    // No se mezclan distancias distintas en la misma línea
    const marcas = todas.filter((marca) => marca.metros === METROS);
    mensaje.textContent = '';
    if (marcas.length === 0) mostrarSinMarcas();
    else dibujarGrafica(marcas);
  } catch (error) {
    if (peticion === ultimaPeticion) mostrarMensaje(error.message);
  }
}

async function main() {
  try {
    rellenarEjercicios(await pedir('/api/ejercicios'));
    selectEjercicio.addEventListener('change', actualizarGrafica);
    selectPeriodo.addEventListener('change', actualizarGrafica);
    await actualizarGrafica();
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

// ---------- MAIN ----------

main();

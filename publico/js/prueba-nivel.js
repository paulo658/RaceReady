// Prueba de nivel: guarda los tiempos de 1000 metros

// ---------- VARIABLES ----------

const METROS = 1000;

// "campo" es el principio del id de sus dos casillas en el HTML
const PRUEBAS = [
  { nombre: 'SkiErg', campo: 'skierg' },
  { nombre: 'Remo', campo: 'remo' },
  { nombre: 'Carrera', campo: 'carrera' }
];

const formulario = document.getElementById('formulario-prueba');
const botonGuardar = document.getElementById('guardar-resultados');
const mensaje = document.getElementById('mensaje');

// ---------- FUNCIONES ----------

function casillaMinutos(prueba) {
  return document.getElementById(`${prueba.campo}-minutos`);
}

function casillaSegundos(prueba) {
  return document.getElementById(`${prueba.campo}-segundos`);
}

function entre0y59(numero) {
  return Number.isInteger(numero) && numero >= 0 && numero <= 59;
}

// Devuelve el tiempo en segundos, o null si la tarjeta está vacía
function leerTiempo(prueba) {
  const minutos = casillaMinutos(prueba).value;
  const segundos = casillaSegundos(prueba).value;
  if (minutos === '' && segundos === '') return null;

  // Una casilla vacía cuenta como 0
  if (!entre0y59(Number(minutos)) || !entre0y59(Number(segundos))) {
    throw new Error(`${prueba.nombre}: los minutos y los segundos van de 0 a 59`);
  }
  const total = Number(minutos) * 60 + Number(segundos);
  if (total === 0) throw new Error(`${prueba.nombre}: el tiempo no puede ser 0`);
  return total;
}

// Lista con las tarjetas rellenadas y su tiempo
function leerTarjetas() {
  const rellenadas = [];
  for (const prueba of PRUEBAS) {
    const segundos = leerTiempo(prueba);
    if (segundos !== null) rellenadas.push({ prueba, segundos });
  }
  return rellenadas;
}

function vaciarTarjeta(prueba) {
  casillaMinutos(prueba).value = '';
  casillaSegundos(prueba).value = '';
}

// Guarda una marca y devuelve true si es el mejor tiempo
async function guardarMarca(ejercicios, prueba, segundos) {
  const ejercicio = ejercicios.find((uno) => uno.nombre === prueba.nombre);
  if (!ejercicio) throw new Error(`No se ha encontrado el ejercicio ${prueba.nombre}`);

  const marca = await pedir('/api/marcas', 'POST', {
    ejercicio_id: ejercicio.id,
    metros: METROS,
    segundos
  });
  return marca.mejora;
}

function mostrarGuardadas(guardadas, mejores) {
  if (guardadas.length === 0) return;
  let texto = `Tiempo guardado: ${guardadas.join(', ')}.`;
  if (mejores.length > 0) texto += ` ¡Nuevo mejor tiempo en ${mejores.join(', ')}!`;
  mensaje.textContent = texto;
}

async function guardarResultados(evento) {
  evento.preventDefault();
  mostrarError('');
  mensaje.textContent = '';
  botonGuardar.disabled = true; // para no guardar dos veces

  const guardadas = [];
  const mejores = [];
  try {
    const tarjetas = leerTarjetas();
    if (tarjetas.length === 0) throw new Error('Rellena al menos una prueba');

    const ejercicios = await pedir('/api/ejercicios');
    for (const { prueba, segundos } of tarjetas) {
      const mejora = await guardarMarca(ejercicios, prueba, segundos);
      guardadas.push(prueba.nombre);
      if (mejora) mejores.push(prueba.nombre);
      vaciarTarjeta(prueba); // si falla la siguiente, esta no se repite
    }
  } catch (error) {
    mostrarError(error.message);
  }

  mostrarGuardadas(guardadas, mejores);
  botonGuardar.disabled = false;
}

function main() {
  formulario.addEventListener('submit', guardarResultados);
}

// ---------- MAIN ----------

main();

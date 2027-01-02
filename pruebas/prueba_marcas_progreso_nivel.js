// Pruebas de servidor.js, marcas.js, progreso.js y prueba-nivel.js
// La base de datos y la página son de mentira: no se toca ningún dato real
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Module = require('module');

// ---------- VARIABLES ----------

const RAIZ = path.join(__dirname, '..');
const PUERTO = 3457;
process.env.SECRETO_SESION = 'secreto-de-prueba';
process.env.PUERTO = String(PUERTO);

let mejorTiempo = null;
let fallos = 0;

// ---------- OBJETOS ----------

const conexionFalsa = {
  async execute(consulta) {
    if (consulta.includes('FROM ejercicios')) return [[{ id: 1 }]];
    if (consulta.includes('MIN(segundos)')) return [[{ mejor: mejorTiempo }]];
    if (consulta.startsWith('INSERT')) return [{ insertId: 7 }];
    return [[]];
  }
};

const cargarOriginal = Module._load;
Module._load = function (nombre, ...resto) {
  if (nombre.endsWith('/conexion')) return conexionFalsa;
  return cargarOriginal.call(this, nombre, ...resto);
};

// ---------- FUNCIONES ----------

async function probar(nombre, esperado, accion) {
  let salido;
  try {
    salido = await accion();
  } catch (error) {
    salido = 'ERROR: ' + error.message;
  }
  const bien = JSON.stringify(salido) === JSON.stringify(esperado);
  if (!bien) fallos++;
  console.log(`${bien ? 'OK' : 'FALLO'} | ${nombre} | esperado: ${JSON.stringify(esperado)} | ha salido: ${JSON.stringify(salido)}`);
}

function crearElemento(etiqueta) {
  return {
    etiqueta,
    value: '',
    textContent: '',
    hijos: [],
    classList: { add() {}, remove() {} },
    setAttribute() {},
    addEventListener() {},
    append(...nuevos) { this.hijos.push(...nuevos); },
    replaceChildren(...nuevos) { this.hijos = nuevos; }
  };
}

// Carga un archivo de la web con una página de mentira
function cargarWeb(archivo, pedir) {
  const elementos = {};
  const entorno = {
    elementos,
    errorMostrado: '',
    URLSearchParams,
    console,
    pedir,
    fechaBonita: (fecha) => fecha,
    document: {
      getElementById(id) {
        if (!elementos[id]) elementos[id] = crearElemento(id);
        return elementos[id];
      },
      createElement: crearElemento,
      createElementNS: (espacio, etiqueta) => crearElemento(etiqueta)
    }
  };
  entorno.mostrarError = (texto) => { entorno.errorMostrado = texto; };
  vm.createContext(entorno);
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'publico', 'js', archivo), 'utf8'), entorno);
  return entorno;
}

const esperar = (ms) => new Promise((seguir) => setTimeout(seguir, ms));

async function probarServidor() {
  console.log('--- servidor.js ---');
  require(path.join(RAIZ, 'servidor', 'servidor.js'));
  await esperar(800);
  const base = `http://127.0.0.1:${PUERTO}`;
  const estado = async (ruta, opciones) => (await fetch(base + ruta, opciones)).status;
  const enviar = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

  await probar('Página de inicio', 200, () => estado('/'));
  await probar('Ruta de api que no existe', 404, () => estado('/api/no-existe'));
  await probar('JSON mal escrito', 400, () => estado('/api/marcas', enviar('{mal')));
  await probar('Más de 20kb de datos', 413, () => estado('/api/marcas', enviar(JSON.stringify({ texto: 'a'.repeat(30000) }))));
  await probar('Ver marcas sin iniciar sesión', 401, () => estado('/api/marcas'));
}

async function probarMarcas() {
  console.log('--- marcas.js ---');
  const rutas = require(path.join(RAIZ, 'servidor', 'rutas', 'marcas.js'));
  const buscar = (metodo) => rutas.stack.find((capa) => capa.route && capa.route.methods[metodo]).route.stack.at(-1).handle;

  // Llama a la ruta con un usuario de mentira ya identificado
  async function llamar(metodo, body, query) {
    const respuesta = { codigo: 200 };
    const res = {
      status(codigo) { respuesta.codigo = codigo; return this; },
      json(datos) { respuesta.datos = datos; }
    };
    await buscar(metodo)({ body, query, session: { usuarioId: 1 } }, res, (error) => { throw error; });
    return respuesta;
  }
  const guardar = (metros, segundos) => llamar('post', { ejercicio_id: 1, metros, segundos });

  await probar('Primera marca: se guarda y no es mejora', [201, false], async () => {
    mejorTiempo = null;
    const r = await guardar(1000, 245);
    return [r.codigo, r.datos.mejora];
  });
  await probar('Marca más rápida: es mejora', [201, true], async () => {
    mejorTiempo = 250;
    const r = await guardar(1000, 245);
    return [r.codigo, r.datos.mejora];
  });
  await probar('Datos vacíos', 400, async () => (await llamar('post', {})).codigo);
  await probar('Segundos: cero, negativo, letras, decimal y enorme', [400, 400, 400, 400, 400], async () => {
    const codigos = [];
    for (const valor of [0, -5, 'abc', 10.5, 999999999]) codigos.push((await guardar(1000, valor)).codigo);
    return codigos;
  });
  await probar('Filtro meses: 3, abc, 0 y 121', [200, 400, 400, 400], async () => {
    const codigos = [];
    for (const meses of ['3', 'abc', '0', '121']) codigos.push((await llamar('get', undefined, { meses })).codigo);
    return codigos;
  });
}

async function probarProgreso() {
  console.log('--- progreso.js ---');
  let marcas = [];
  const ejercicios = ['SkiErg', 'Remo', 'Carrera'].map((nombre, i) => ({ id: i + 1, nombre }));
  const web = cargarWeb('progreso.js', async (ruta) => (ruta === '/api/ejercicios' ? ejercicios : marcas));
  await esperar(50);
  const marca = (segundos, metros = 1000) => ({ segundos, metros, fecha: '2027-01-01 10:30:00' });

  // Cuenta los puntos y las líneas de la gráfica
  async function dibujar(lista) {
    marcas = lista;
    await web.actualizarGrafica();
    const svg = web.elementos.grafica.hijos[0];
    const contar = (etiqueta) => (svg ? svg.hijos.filter((hijo) => hijo.etiqueta === etiqueta).length : 0);
    return [contar('circle'), contar('polyline')];
  }

  await probar('Formato de 245, 0 y 3600 segundos', ['04:05', '00:00', '60:00'], () => [245, 0, 3600].map((n) => web.formatoTiempo(n)));
  await probar('Tres marcas: 3 puntos y 1 línea', [3, 1], () => dibujar([marca(250), marca(245), marca(240)]));
  await probar('Una marca: 1 punto y sin línea', [1, 0], () => dibujar([marca(245)]));
  await probar('Marca de 500 metros: no se mezcla', [1, 0], () => dibujar([marca(245), marca(100, 500)]));
  await probar('Sin marcas: sale el aviso', [0, 0, true], async () => {
    const cuenta = await dibujar([]);
    return [...cuenta, web.elementos.mensaje.textContent.includes('No tienes tiempos')];
  });
}

async function probarNivel() {
  console.log('--- prueba-nivel.js ---');
  const enviados = [];
  const web = cargarWeb('prueba-nivel.js', async (ruta, metodo, datos) => {
    if (ruta === '/api/ejercicios') return [{ id: 1, nombre: 'SkiErg' }];
    enviados.push(datos.segundos);
    return { mejora: true };
  });

  // Rellena la tarjeta de SkiErg y pulsa guardar
  async function guardar(minutos, segundos) {
    enviados.length = 0;
    web.document.getElementById('skierg-minutos').value = minutos;
    web.document.getElementById('skierg-segundos').value = segundos;
    await web.guardarResultados({ preventDefault() {} });
    return [enviados.join(','), web.errorMostrado];
  }
  const rango = 'SkiErg: los minutos y los segundos van de 0 a 59';

  await probar('4 minutos y 5 segundos', ['245', ''], () => guardar('4', '5'));
  await probar('Todo vacío', ['', 'Rellena al menos una prueba'], () => guardar('', ''));
  await probar('Tiempo cero', ['', 'SkiErg: el tiempo no puede ser 0'], () => guardar('0', '0'));
  await probar('Solo minutos, segundos vacíos', ['240', ''], () => guardar('4', ''));
  await probar('Minutos: negativo, letras, decimal y 60', [rango, rango, rango, rango], async () => {
    const errores = [];
    for (const valor of ['-1', 'abc', '4.5', '60']) errores.push((await guardar(valor, '5'))[1]);
    return errores;
  });
}

async function main() {
  for (const grupo of [probarServidor, probarMarcas, probarProgreso, probarNivel]) {
    try {
      await grupo();
    } catch (error) {
      console.log('NO SE HA PODIDO PROBAR: ' + error.message);
    }
  }
  console.log(`Casos que no han salido como se esperaba: ${fallos}`);
  process.exit(0);
}

// ---------- MAIN ----------

main();

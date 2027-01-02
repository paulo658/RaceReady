// Prueba servidor.js, entrenamientos.js, dashboard.js, en-entrenamiento.js e historial.js
// La base de datos y el navegador son simulados: no se toca ningún dato real
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const PUERTO = 3999;
let fallos = 0;

function comprobar(caso, esperado, obtenido) {
  const bien = JSON.stringify(esperado) === JSON.stringify(obtenido);
  if (!bien) fallos++;
  console.log(`${bien ? 'BIEN ' : 'FALLO'} | ${caso} | esperado: ${JSON.stringify(esperado)} | obtenido: ${JSON.stringify(obtenido)}`);
}

// Si un grupo no se puede ejecutar, se avisa y se sigue con el siguiente
async function grupo(nombre, funcion) {
  console.log(`--- ${nombre} ---`);
  try {
    await funcion();
  } catch (error) {
    console.log(`NO TERMINADO | ${nombre} | ${error.stack}`);
  }
}

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

// ---------- NAVEGADOR SIMULADO ----------

function crearElemento() {
  const clases = new Set();
  return {
    textContent: '', href: '', hijos: [], eventos: {},
    classList: {
      add: (c) => clases.add(c),
      remove: (c) => clases.delete(c),
      contains: (c) => clases.has(c),
      toggle: (c, poner) => (poner ? clases.add(c) : clases.delete(c))
    },
    append(...nuevos) { this.hijos.push(...nuevos); },
    replaceChildren(...nuevos) { this.hijos = nuevos; },
    addEventListener(tipo, funcion) { this.eventos[tipo] = funcion; },
    setAttribute() {}
  };
}

// Ejecuta un archivo de publico/js con respuestas simuladas del servidor
async function abrirPagina(archivo, pedir, search = '', guardado = {}) {
  const elementos = {};
  const errores = [];
  const contexto = vm.createContext({
    console, URLSearchParams, pedir,
    document: {
      getElementById: (id) => (elementos[id] = elementos[id] || crearElemento()),
      createElement: crearElemento
    },
    window: { location: { search, href: '' }, confirm: () => true },
    sessionStorage: {
      getItem: (clave) => (clave in guardado ? guardado[clave] : null),
      setItem: (clave, valor) => { guardado[clave] = valor; },
      removeItem: (clave) => { delete guardado[clave]; }
    },
    setInterval: () => 0,
    fechaBonita: (fecha) => fecha,
    diaHoy: () => 4,
    mostrarError: (texto) => { if (texto) errores.push(texto); }
  });
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'publico', 'js', archivo), 'utf8'), contexto);
  await esperar(20);
  return { contexto, elementos, errores, guardado };
}

const texto = (pagina, id) => pagina.elementos[id].textContent;

async function probarDashboard() {
  const resumen = {
    nombre: 'Ana', nivel: 'Medio', dias_restantes: 10, porcentaje: 50,
    competicion: { nombre: 'Carrera', fecha: '2027-04-18' },
    proximo: { dia: 7, tipo: 'Fuerza', minutos: 45 }
  };
  let p = await abrirPagina('dashboard.js', async () => resumen);
  comprobar('Resumen normal', ['Hola, Ana', 'Carrera', '10 días', 'Domingo · Fuerza', '50%'],
    ['saludo', 'competicion-nombre', 'dias-restantes', 'proximo-entrenamiento', 'porcentaje-progreso'].map((id) => texto(p, id)));
  comprobar('Días 0, 1 y -3', ['¡Es hoy!', '1 día', 'Ya ha pasado'], [0, 1, -3].map(p.contexto.textoDias));

  p = await abrirPagina('dashboard.js', async () => ({ ...resumen, competicion: null, dias_restantes: null }));
  comprobar('Sin competición', ['nueva-competicion.html', true],
    [p.elementos['tarjeta-competicion'].href, p.elementos['tarjeta-cuenta-atras'].classList.contains('oculto')]);

  p = await abrirPagina('dashboard.js', async () => ({ ...resumen, proximo: null, porcentaje: 0 }));
  comprobar('Sin plan', ['crear-plan.html', '0%'], [p.elementos['tarjeta-proximo'].href, texto(p, 'porcentaje-progreso')]);

  p = await abrirPagina('dashboard.js', async () => { throw new Error('Sin conexión'); });
  comprobar('Error del servidor', ['Sin conexión'], p.errores);
}

async function probarEnEntrenamiento() {
  const ejercicio = { id: 1, nombre: 'Remo', series: 3, cantidad: 500, medida: 'metros', peso_kg: null, nota: null };
  const plan = { sesiones: [
    { id: 5, dia: 3, tipo: 'Fuerza', ejercicios: [ejercicio] },
    { id: 6, dia: 4, tipo: 'Descanso', ejercicios: [] }
  ] };
  const envios = [];
  const pedir = async (ruta, metodo, datos) => {
    if (metodo === 'POST') { envios.push(datos); return {}; }
    return plan;
  };

  let p = await abrirPagina('en-entrenamiento.js', pedir, '?dia=3',
    { 'inicio-entrenamiento-5': String(Date.now() - 65000) });
  comprobar('Día normal: una tarjeta y ningún error', [1, []], [p.elementos['lista-ejercicios'].hijos.length, p.errores]);
  comprobar('Reloj con 0, 3725 y 360000 segundos', ['00:00:00', '01:02:05', '100:00:00'],
    [0, 3725, 360000].map(p.contexto.formatoReloj));

  await p.contexto.finalizar();
  const enviado = envios[0] || {};
  comprobar('Finalizar tras unos 65 segundos', [5, true, 'historial.html', false],
    [enviado.sesion_id, enviado.segundos >= 65 && enviado.segundos <= 67, p.contexto.window.location.href, 'inicio-entrenamiento-5' in p.guardado]);

  const dias = [];
  for (const valor of ['', '?dia=0', '?dia=-1', '?dia=8', '?dia=abc', '?dia=2.5']) {
    p = await abrirPagina('en-entrenamiento.js', pedir, valor);
    dias.push(p.contexto.leerDia());
  }
  comprobar('Día vacío, 0, -1, 8, abc y 2.5 usan el de hoy (4)', [4, 4, 4, 4, 4, 4], dias);
  comprobar('Día de descanso', 'Este día es de descanso', texto(p, 'mensaje'));

  p = await abrirPagina('en-entrenamiento.js', async () => null, '?dia=3');
  comprobar('Sin plan', 'Todavía no tienes plan', texto(p, 'mensaje'));
}

async function probarHistorial() {
  const hecho = { id: 1, sesion_id: 5, tipo: 'Fuerza', fecha: '2027-04-18 10:30:00', segundos: 2730 };
  let p = await abrirPagina('historial.js', async () => [hecho]);
  const tarjetas = p.elementos['lista-historial'].hijos;
  comprobar('Lista con un entrenamiento', 1, tarjetas.length);
  comprobar('Duración de 0, 59, 2730 y 3725', ['0:00', '0:59', '45:30', '1:02:05'],
    [0, 59, 2730, 3725].map(p.contexto.textoDuracion));

  tarjetas[0].eventos.click({ preventDefault() {} });
  comprobar('Detalle al pulsar', ['2027-04-18', 'Fuerza', '10:30', '45:30'],
    ['detalle-fecha', 'detalle-tipo', 'detalle-hora', 'detalle-tiempo'].map((id) => texto(p, id)));

  p = await abrirPagina('historial.js', async () => []);
  comprobar('Historial vacío', 'Todavía no has hecho ningún entrenamiento', texto(p, 'mensaje'));

  p = await abrirPagina('historial.js', async () => { throw new Error('Sin conexión'); });
  comprobar('Error del servidor', ['Sin conexión'], p.errores);
}

// ---------- BASE DE DATOS SIMULADA ----------

let conPlan = true;

async function execute(sql, datos) {
  if (sql.includes('INSERT INTO entrenamientos')) return [{ insertId: 9 }];
  if (sql.includes('JOIN planes')) return [datos[0] === 5 ? [{ id: 5, tipo: 'Fuerza' }] : []];
  if (sql.includes('FROM usuarios')) return [[{ nombre: 'Ana', nivel: 'Medio' }]];
  if (sql.includes('FROM competiciones')) return [[]];
  if (sql.includes('FROM planes')) return [conPlan ? [{ id: 1 }] : []];
  if (sql.includes('COUNT(')) return [[{ dias: 1 }]];
  if (sql.includes('FROM sesiones')) {
    return [[{ id: 5, dia: 3, tipo: 'Fuerza', minutos: 45 }, { id: 7, dia: 5, tipo: 'Carrera', minutos: 30 }]];
  }
  return [[]];
}

function simularConexion() {
  const ruta = require.resolve('../servidor/conexion');
  require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports: { execute, query: execute } };
}

async function probarRutas() {
  const express = require('express');
  const rutas = require('../servidor/rutas/entrenamientos');
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => { req.session = { usuarioId: 1 }; next(); });
  app.use('/api', rutas);
  const servidor = app.listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  const base = `http://127.0.0.1:${servidor.address().port}/api`;
  const enviar = async (datos) => {
    const r = await fetch(`${base}/entrenamientos`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos)
    });
    return r.status;
  };

  comprobar('Guardar normal', 201, await enviar({ sesion_id: 5, segundos: 1800 }));
  comprobar('Datos vacíos', 400, await enviar({}));
  const raros = [];
  for (const segundos of [0, -5, 'abc', 10.5, 21601]) raros.push(await enviar({ sesion_id: 5, segundos }));
  comprobar('Segundos 0, -5, abc, 10.5 y 21601', [400, 400, 400, 400, 400], raros);
  comprobar('Sesión que no es del usuario', 404, await enviar({ sesion_id: 99, segundos: 60 }));

  let resumen = await (await fetch(`${base}/resumen`)).json();
  comprobar('Resumen con 1 día de 2', [50, 5], [resumen.porcentaje, resumen.proximo && resumen.proximo.id]);
  conPlan = false;
  resumen = await (await fetch(`${base}/resumen`)).json();
  comprobar('Resumen sin plan', [0, null], [resumen.porcentaje, resumen.proximo]);
  servidor.close();
}

async function probarServidor() {
  const hijo = spawnSync(process.execPath, [path.join(RAIZ, 'servidor', 'servidor.js')], {
    env: { ...process.env, SECRETO_SESION: '', PUERTO: '3998' }, encoding: 'utf8', timeout: 10000
  });
  comprobar('Sin SECRETO_SESION no arranca', [1, true], [hijo.status, hijo.stderr.includes('Falta SECRETO_SESION')]);
  if (hijo.status !== 1 || !hijo.stderr.includes('Falta')) console.log(hijo.stderr);

  process.env.SECRETO_SESION = 'secreto-de-prueba';
  process.env.PUERTO = String(PUERTO);
  require('../servidor/servidor');
  await esperar(500);
  const base = `http://127.0.0.1:${PUERTO}`;
  const enviar = async (body) => (await fetch(`${base}/api/entrenamientos`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body
  })).status;

  comprobar('Página de inicio', 200, (await fetch(`${base}/index.html`)).status);
  comprobar('Ruta que no existe', 404, (await fetch(`${base}/api/no-existe`)).status);
  comprobar('JSON mal escrito', 400, await enviar('{mal'));
  comprobar('Más de 20 kb', 413, await enviar(JSON.stringify({ texto: 'a'.repeat(30000) })));
  comprobar('Entrenamientos sin iniciar sesión', 401, (await fetch(`${base}/api/entrenamientos`)).status);
}

async function main() {
  await grupo('publico/js/dashboard.js', probarDashboard);
  await grupo('publico/js/en-entrenamiento.js', probarEnEntrenamiento);
  await grupo('publico/js/historial.js', probarHistorial);
  simularConexion();
  await grupo('servidor/rutas/entrenamientos.js', probarRutas);
  await grupo('servidor/servidor.js', probarServidor);
  console.log(`Casos con fallo: ${fallos}`);
  process.exit(0);
}

main();

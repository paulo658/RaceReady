// Prueba el servidor, las rutas del plan y 4 páginas, con base de datos y navegador simulados
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const { createRequire } = require('module');

const RAIZ = path.join(__dirname, '..');
const SERVIDOR = path.join(RAIZ, 'servidor', 'servidor.js');
const PUERTO = 3988;
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function comprobar(caso, esperado, obtenido) {
  const a = JSON.stringify(esperado);
  const b = JSON.stringify(obtenido);
  console.log((a === b ? 'BIEN' : 'FALLO') + ' | ' + caso + ' | esperado: ' + a + ' | ha salido: ' + b);
}

// ---------- NAVEGADOR SIMULADO ----------

class Elemento {
  constructor(etiqueta) {
    this.etiqueta = etiqueta;
    this.hijos = [];
    this.value = '';
    this.textContent = '';
    this.disabled = false;
    this.atributos = {};
    this.oyentes = {};
    this.opciones = {};
    const clases = new Set(['oculto']);
    this.classList = {
      add: (c) => clases.add(c),
      remove: (c) => clases.delete(c),
      contains: (c) => clases.has(c)
    };
  }
  append(...hijos) { this.hijos.push(...hijos); }
  replaceChildren(...hijos) { this.hijos = hijos; }
  setAttribute(nombre, valor) { this.atributos[nombre] = valor; }
  addEventListener(tipo, funcion) { this.oyentes[tipo] = funcion; }
  querySelector(selector) {
    const numero = selector.match(/[0-9]+/)[0];
    if (!this.opciones[numero]) this.opciones[numero] = new Elemento('option');
    return this.opciones[numero];
  }
}

function textoDe(elemento) {
  return [elemento.textContent, ...elemento.hijos.map(textoDe)].filter(Boolean).join(' / ');
}

// Carga una página. responder(ruta, metodo, datos) hace de servidor
async function abrir(archivo, busqueda, responder) {
  const elementos = {};
  const pagina = { error: '', enviado: null };
  pagina.el = (id) => {
    if (!elementos[id]) elementos[id] = new Elemento('div');
    return elementos[id];
  };
  pagina.window = { location: { search: busqueda, href: '' } };
  const contexto = {
    window: pagina.window,
    document: { getElementById: pagina.el, createElement: (e) => new Elemento(e) },
    URLSearchParams,
    Option: class extends Elemento {
      constructor(texto, valor) {
        super('option');
        this.textContent = texto;
        this.value = valor;
      }
    },
    diaHoy: () => 2,
    mostrarError: (texto) => { pagina.error = texto; },
    pedir: async (ruta, metodo, datos) => {
      if (metodo) pagina.enviado = { ruta, metodo, datos };
      return responder(ruta, metodo, datos);
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'publico', 'js', archivo), 'utf8'), contexto);
  await esperar(20);
  return pagina;
}

async function enviar(pagina, formulario) {
  await pagina.el(formulario).oyentes.submit({ preventDefault() {} });
}

function crearPlanFalso() {
  const sesiones = [1, 2, 3, 4, 5, 6, 7].map((dia) => ({
    id: dia, dia, tipo: dia === 7 ? 'Descanso' : 'Fuerza', minutos: dia === 7 ? null : 60, ejercicios: []
  }));
  sesiones[0].ejercicios = [
    { id: 10, ejercicio_id: 1, nombre: 'Sentadilla', medida: 'repeticiones', series: 4, cantidad: '6-8', peso_kg: 62.5, nota: null },
    { id: 11, ejercicio_id: 2, nombre: 'Remo', medida: 'metros', series: 1, cantidad: '500', peso_kg: null, nota: 'Suave' },
    { id: 12, ejercicio_id: 1, nombre: 'Barra', medida: 'repeticiones', series: 1, cantidad: '5', peso_kg: 0, nota: null }
  ];
  return { id: 2, nombre: 'Plan', sesiones };
}

const fallar = () => { throw new Error('Error de prueba'); };

async function probarCrearPlan() {
  const casos = [
    ['normal', '  Mi plan  ', '8', { nombre: 'Mi plan', objetivo: 'Mejorar fuerza', semanas: 8 }],
    ['nombre con solo espacios', '   ', '4', { nombre: '', objetivo: 'Mejorar fuerza', semanas: 4 }],
    ['semanas vacías', 'Plan', '', { nombre: 'Plan', objetivo: 'Mejorar fuerza', semanas: 0 }],
    ['semanas con decimales', 'Plan', '4.5', { nombre: 'Plan', objetivo: 'Mejorar fuerza', semanas: 4.5 }]
  ];
  for (const [caso, nombre, semanas, esperado] of casos) {
    const p = await abrir('crear-plan.js', '', () => ({}));
    p.el('nombre').value = nombre;
    p.el('objetivo').value = 'Mejorar fuerza';
    p.el('semanas').value = semanas;
    await enviar(p, 'form-crear-plan');
    comprobar('crear-plan: datos enviados, ' + caso, esperado, p.enviado.datos);
    if (caso === 'normal') comprobar('crear-plan: vuelve al plan', 'plan.html', p.window.location.href);
  }
  const p = await abrir('crear-plan.js', '', fallar);
  await enviar(p, 'form-crear-plan');
  comprobar('crear-plan: error del servidor, mensaje y botón activo', ['Error de prueba', false], [p.error, p.el('boton-guardar-plan').disabled]);
}

async function probarEntrenamiento() {
  const plan = () => crearPlanFalso();
  let p = await abrir('entrenamiento.js', '?dia=1', plan);
  comprobar('entrenamiento: día normal', 'Lunes · 60 min', p.el('sesion-detalle').textContent);
  comprobar('entrenamiento: tarjetas con peso decimal, sin peso y cero', [
    'Sentadilla / 4 x 6-8 repeticiones / 62,5 kg / Modificar',
    'Remo / 1 x 500 metros / Sin peso / Suave / Modificar',
    'Barra / 1 x 5 repeticiones / 0 kg / Modificar'
  ], p.el('lista-ejercicios').hijos.map(textoDe));
  for (const dia of ['', 'abc', '0', '-1', '2.5', '99999999999']) {
    p = await abrir('entrenamiento.js', '?dia=' + dia, plan);
    comprobar('entrenamiento: dia=[' + dia + '] usa hoy (martes)', 'Martes · 60 min', p.el('sesion-detalle').textContent);
  }
  p = await abrir('entrenamiento.js', '?dia=7', plan);
  comprobar('entrenamiento: descanso sin minutos ni botón', ['Domingo', true], [p.el('sesion-detalle').textContent, p.el('boton-iniciar').classList.contains('oculto')]);
  p = await abrir('entrenamiento.js', '?dia=1', () => null);
  comprobar('entrenamiento: sin plan se ve el aviso', false, p.el('sin-plan').classList.contains('oculto'));
}

async function probarModificar() {
  const responder = (ruta) => {
    if (ruta === '/api/plan') return crearPlanFalso();
    if (ruta === '/api/ejercicios') {
      return [{ id: 1, nombre: 'Sentadilla', categoria: 'Fuerza' }, { id: 2, nombre: 'Remo', categoria: 'Cardio' }];
    }
    return { ok: true };
  };
  let p = await abrir('modificar-entrenamiento.js', '?dia=1&id=10', responder);
  comprobar('modificar: formulario relleno', [1, 4, '6-8', 62.5, 1], ['ejercicio_id', 'series', 'cantidad', 'peso_kg', 'dia'].map((id) => p.el(id).value));
  comprobar('modificar: domingo bloqueado y lunes no', [true, false], [7, 1].map((d) => p.el('dia').querySelector('option' + d).disabled));
  p.el('peso_kg').value = '';
  p.el('dia').value = '3';
  await enviar(p, 'form-modificar');
  comprobar('modificar: peso vacío se envía como null', { ejercicio_id: 1, series: 4, cantidad: '6-8', peso_kg: null, dia: 3 }, p.enviado.datos);
  comprobar('modificar: vuelve al día elegido', 'entrenamiento.html?dia=3', p.window.location.href);
  for (const id of ['', 'abc', '-1', '999999999']) {
    p = await abrir('modificar-entrenamiento.js', '?id=' + id, responder);
    comprobar('modificar: id=[' + id + '] da aviso y no deja guardar', ['No se ha encontrado ese ejercicio en tu plan', true], [p.error, p.el('boton-guardar-ejercicio').disabled]);
  }
  p = await abrir('modificar-entrenamiento.js', '?id=10', () => null);
  comprobar('modificar: sin plan', 'Todavía no tienes plan', p.error);
}

async function probarPlan() {
  let p = await abrir('plan.js', '', () => crearPlanFalso());
  const dias = p.el('lista-dias').hijos;
  comprobar('plan: salen 7 días', 7, dias.length);
  comprobar('plan: lunes es un enlace', ['a', 'entrenamiento.html?dia=1', 'Lunes / Fuerza / ›'], [dias[0].etiqueta, dias[0].href, textoDe(dias[0])]);
  comprobar('plan: descanso no es un enlace', ['div', 'Domingo / Descanso'], [dias[6].etiqueta, textoDe(dias[6])]);
  p = await abrir('plan.js', '', () => null);
  comprobar('plan: sin plan se ve el aviso', false, p.el('sin-plan').classList.contains('oculto'));
  p = await abrir('plan.js', '', () => ({ sesiones: [] }));
  comprobar('plan: lista de sesiones vacía', [0, ''], [p.el('lista-dias').hijos.length, p.error]);
  p = await abrir('plan.js', '', fallar);
  comprobar('plan: error del servidor', 'Error de prueba', p.error);
}

// ---------- BASE DE DATOS SIMULADA ----------

let planGuardado = null;
let cambio = null;

async function execute(sql, datos) {
  const empieza = (texto) => sql.startsWith(texto);
  if (empieza('INSERT INTO usuarios')) return [{ insertId: 1 }];
  if (empieza('INSERT INTO planes')) {
    planGuardado = { id: 2, nombre: datos[1], objetivo: datos[2], semanas: datos[3] };
    return [{ insertId: 2 }];
  }
  if (empieza('UPDATE sesion_ejercicios')) {
    cambio = datos;
    return [{}];
  }
  if (empieza('INSERT INTO') || empieza('UPDATE planes')) return [{}];
  if (sql.includes('FOR UPDATE') || sql.includes('usuario_id IS NULL')) return [[{ id: 1 }]];
  if (sql.includes('FROM planes')) return [planGuardado ? [{ ...planGuardado }] : []];
  if (empieza('SELECT id, dia, tipo')) return [crearPlanFalso().sesiones];
  if (empieza('SELECT se.id, se.sesion_id, se.ejercicio_id')) {
    return [[{ id: 10, sesion_id: 1, ejercicio_id: 1, nombre: 'Sentadilla', medida: 'repeticiones', series: 4, cantidad: '6-8', peso_kg: '62.5', nota: null }]];
  }
  if (empieza('SELECT se.id, se.sesion_id, se.orden')) {
    return [datos[0] === 10 ? [{ id: 10, sesion_id: 1, orden: 1, plan_id: 2, dia: 1 }] : []];
  }
  if (empieza('SELECT id, tipo FROM sesiones')) return [crearPlanFalso().sesiones.filter((s) => s.dia === datos[1])];
  if (sql.includes('COALESCE')) return [[{ siguiente: 3 }]];
  if (empieza('SELECT id FROM ejercicios')) return [datos[0] <= 2 ? [{ id: datos[0] }] : []];
  if (sql.includes('FROM ejercicios')) return [[{ id: 1, nombre: 'Sentadilla', categoria: 'Fuerza' }]];
  if (sql.includes('FROM usuarios')) return [[{ id: 1, nombre: 'Ana', email: 'ana@example.com', nivel: 'Principiante' }]];
  throw new Error('Consulta no simulada: ' + sql);
}

async function pedirHttp(metodo, ruta, cuerpo, cookie) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const body = cuerpo === undefined || typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
  const r = await fetch('http://127.0.0.1:' + PUERTO + ruta, { method: metodo, headers, body });
  const texto = await r.text();
  let datos = null;
  try { datos = JSON.parse(texto); } catch (error) { datos = null; }
  return { codigo: r.status, datos, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
}

async function probarServidor() {
  const sinSecreto = spawnSync(process.execPath, [SERVIDOR], {
    env: { ...process.env, SECRETO_SESION: '', PUERTO: '3989' }, timeout: 5000, encoding: 'utf8'
  });
  comprobar('servidor: sin SECRETO_SESION no arranca', 1, sinSecreto.status);

  const mysql = createRequire(SERVIDOR)('mysql2/promise');
  const nada = async () => {};
  mysql.createPool = () => ({
    execute,
    getConnection: async () => ({ execute, beginTransaction: nada, commit: nada, rollback: nada, release() {} })
  });
  process.env.SECRETO_SESION = 'secreto-de-prueba';
  process.env.PUERTO = String(PUERTO);
  require(SERVIDOR);
  await esperar(1000);

  comprobar('servidor: página normal', 200, (await pedirHttp('GET', '/plan.html')).codigo);
  comprobar('servidor: ruta que no existe', 404, (await pedirHttp('GET', '/api/nada')).codigo);
  comprobar('servidor: JSON roto', 400, (await pedirHttp('POST', '/api/login', '{roto')).codigo);
  comprobar('servidor: más de 20kb', 413, (await pedirHttp('POST', '/api/login', { email: 'a'.repeat(30000) })).codigo);

  const alta = await pedirHttp('POST', '/api/registro', { nombre: 'Ana', email: 'ana@example.com', clave: 'clave1234' });
  comprobar('preparación: registro para tener sesión', 201, alta.codigo);
  const c = alta.cookie;

  comprobar('rutas: plan sin sesión', 401, (await pedirHttp('GET', '/api/plan')).codigo);
  const vacio = await pedirHttp('GET', '/api/plan', undefined, c);
  comprobar('rutas: usuario sin plan', [200, null], [vacio.codigo, vacio.datos]);
  comprobar('rutas: categoría normal', 200, (await pedirHttp('GET', '/api/ejercicios?categoria=Fuerza', undefined, c)).codigo);
  comprobar('rutas: categoría inventada', 400, (await pedirHttp('GET', '/api/ejercicios?categoria=abc', undefined, c)).codigo);

  const plan = { nombre: 'Mi plan', objetivo: 'Mejorar fuerza', semanas: 8 };
  for (const [caso, malo] of [
    ['vacío', {}], ['nombre con espacios', { ...plan, nombre: '   ' }], ['nombre de 101 letras', { ...plan, nombre: 'a'.repeat(101) }],
    ['semanas 0', { ...plan, semanas: 0 }], ['semanas en letras', { ...plan, semanas: 'ocho' }]
  ]) {
    comprobar('rutas: crear plan, ' + caso, 400, (await pedirHttp('POST', '/api/planes', malo, c)).codigo);
  }
  const creado = await pedirHttp('POST', '/api/planes', plan, c);
  comprobar('rutas: crear plan normal', [201, 'Mi plan', 7], [creado.codigo, creado.datos.nombre, (creado.datos.sesiones || []).length]);
  comprobar('rutas: el peso llega como número', 62.5, creado.datos.sesiones && creado.datos.sesiones[0].ejercicios[0].peso_kg);

  const bueno = { ejercicio_id: 2, series: 3, cantidad: '6-8', peso_kg: 9999.9, dia: 3 };
  const ruta = '/api/sesion-ejercicios/';
  comprobar('rutas: modificar normal', 200, (await pedirHttp('PUT', ruta + '10', bueno, c)).codigo);
  comprobar('rutas: datos guardados al cambiar de día', [3, 2, 3, 3, '6-8', 9999.9, 10], cambio);
  for (const [caso, id, cambios, codigo] of [
    ['series 0', '10', { series: 0 }, 400], ['series decimales', '10', { series: 2.5 }, 400],
    ['cantidad en letras', '10', { cantidad: 'diez' }, 400], ['peso negativo', '10', { peso_kg: -1 }, 400],
    ['peso muy grande', '10', { peso_kg: 10000 }, 400], ['día de descanso', '10', { dia: 7 }, 400],
    ['ejercicio que no existe', '10', { ejercicio_id: 500 }, 400],
    ['id en letras', 'abc', {}, 404], ['id que no es suyo', '99', {}, 404]
  ]) {
    comprobar('rutas: modificar, ' + caso, codigo, (await pedirHttp('PUT', ruta + id, { ...bueno, ...cambios }, c)).codigo);
  }
}

async function main() {
  await probarCrearPlan();
  await probarEntrenamiento();
  await probarModificar();
  await probarPlan();
  await probarServidor();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('La prueba se ha parado:', error);
    process.exit(1);
  });

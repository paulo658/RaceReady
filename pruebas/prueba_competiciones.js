// Prueba el servidor, las rutas de competiciones y sus 3 páginas.
// La base de datos y el navegador son simulados
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');

const RAIZ = path.join(__dirname, '..');
const RUTA_CONEXION = path.join(RAIZ, 'servidor', 'conexion.js');
const PUERTO = 3988;
const URL_BASE = 'http://127.0.0.1:' + PUERTO;
const FUTURO = (new Date().getFullYear() + 1) + '-04-18';

// ---------- BASE DE DATOS SIMULADA ----------

const mysql = createRequire(RUTA_CONEXION)('mysql2/promise');
const usuarios = [];
const competiciones = [];
const checklist = [];

async function execute(sqlOriginal, d) {
  const sql = sqlOriginal.split(/[ \n\r\t]+/).join(' ').trim();
  const copia = (filas) => [filas.map((f) => ({ ...f }))];

  if (sql.startsWith('INSERT INTO usuarios')) {
    const id = usuarios.length + 1;
    usuarios.push({ id, nombre: d[0], email: d[1], clave_hash: d[2], nivel: 'Principiante' });
    return [{ insertId: id }];
  }
  if (sql.startsWith('INSERT INTO avisos')) return [{}];
  if (sql.includes('FROM usuarios WHERE email')) return copia(usuarios.filter((u) => u.email === d[0]));
  if (sql.includes('FROM usuarios WHERE id')) return copia(usuarios.filter((u) => u.id === d[0]));

  if (sql.startsWith('INSERT INTO competiciones')) {
    const id = competiciones.length + 1;
    competiciones.push({ id, usuario_id: d[0], tipo: d[1], nombre: d[2], fecha: d[3], categoria: d[4], objetivo: d[5], activa: d[6] });
    return [{ insertId: id }];
  }
  if (sql.startsWith('INSERT INTO checklist')) {
    const id = checklist.length + 1;
    checklist.push({ id, competicion_id: d[0], grupo: d[1], texto: d[2], hecho: 0 });
    return [{ insertId: id }];
  }
  if (sql.startsWith('UPDATE competiciones SET activa = FALSE')) {
    competiciones.filter((c) => c.usuario_id === d[0]).forEach((c) => { c.activa = 0; });
    return [{}];
  }
  if (sql.startsWith('UPDATE competiciones SET activa = TRUE')) {
    competiciones.filter((c) => c.id === d[0] && c.usuario_id === d[1]).forEach((c) => { c.activa = 1; });
    return [{}];
  }
  if (sql.startsWith('UPDATE checklist')) {
    checklist.filter((e) => e.id === d[1]).forEach((e) => { e.hecho = d[0]; });
    return [{}];
  }
  if (sql.includes('FROM checklist ch')) {
    return copia(checklist.filter((e) => e.id === d[0]
      && competiciones.some((c) => c.id === e.competicion_id && c.usuario_id === d[1])));
  }
  if (sql.includes('FROM checklist WHERE competicion_id')) {
    return copia(checklist.filter((e) => e.competicion_id === d[0]));
  }
  if (sql.includes('FROM competiciones WHERE id = ? AND usuario_id = ?')) {
    return copia(competiciones.filter((c) => c.id === d[0] && c.usuario_id === d[1]));
  }
  if (sql.includes('FROM competiciones WHERE usuario_id = ?')) {
    return copia(competiciones.filter((c) => c.usuario_id === d[0]));
  }
  throw new Error('Consulta no simulada: ' + sql);
}

const nada = async () => {};
mysql.createPool = () => ({
  execute,
  getConnection: async () => ({ execute, beginTransaction: nada, commit: nada, rollback: nada, release() {} })
});

// ---------- AYUDAS ----------

function comprobar(caso, esperado, obtenido) {
  const bien = esperado === obtenido;
  console.log((bien ? 'BIEN' : 'FALLO') + ' | ' + caso + ' | esperado: ' + esperado + ' | ha salido: ' + obtenido);
}

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function llamar(metodo, ruta, cuerpo, cookie) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const body = cuerpo === undefined || typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
  const respuesta = await fetch(URL_BASE + ruta, { method: metodo, headers, body });
  const texto = await respuesta.text();
  let datos = null;
  try { datos = JSON.parse(texto); } catch (error) { datos = null; }
  return { codigo: respuesta.status, datos, cookie: (respuesta.headers.get('set-cookie') || '').split(';')[0] };
}

// ---------- NAVEGADOR SIMULADO ----------

function nuevoElemento() {
  const clases = new Set(['oculto']);
  const eventos = {};
  return {
    style: {}, value: '', textContent: '', children: [], disabled: false, eventos, clases,
    classList: {
      add: (c) => clases.add(c),
      remove: (c) => clases.delete(c),
      toggle: (c, poner) => (poner ? clases.add(c) : clases.delete(c))
    },
    append(...hijos) { this.children.push(...hijos); },
    replaceChildren(...hijos) { this.children = hijos; },
    setAttribute() {},
    addEventListener(nombre, funcion) { eventos[nombre] = funcion; }
  };
}

// responder(ruta, opciones) devuelve { codigo, datos } o lanza un error
async function abrirPagina(nombre, search, responder) {
  const elementos = {};
  const coger = (id) => (elementos[id] = elementos[id] || nuevoElemento());
  const window = { location: { search, pathname: '/' + nombre + '.html', href: '' } };
  const peticiones = [];
  const contexto = vm.createContext({
    window, URLSearchParams, console,
    document: { getElementById: coger, querySelector: () => coger('error'), createElement: nuevoElemento },
    fetch: async (ruta, opciones) => {
      peticiones.push({ ruta, metodo: opciones.method, body: opciones.body });
      const r = responder(ruta, opciones);
      return { ok: r.codigo < 400, status: r.codigo, json: async () => r.datos };
    }
  });
  const leer = (archivo) => fs.readFileSync(path.join(RAIZ, 'publico', 'js', archivo), 'utf8');
  vm.runInContext(leer('comun.js') + '\n' + leer(nombre + '.js'), contexto);
  await esperar(20);
  return { coger, window, peticiones };
}

// ---------- PRUEBAS ----------

async function probarServidor() {
  comprobar('servidor: página normal', 200, (await llamar('GET', '/competiciones.html')).codigo);
  comprobar('servidor: sin sesión', 401, (await llamar('GET', '/api/competiciones')).codigo);
  comprobar('servidor: ruta que no existe', 404, (await llamar('GET', '/api/nada')).codigo);
  comprobar('servidor: JSON roto', 400, (await llamar('POST', '/api/competiciones', '{roto')).codigo);
  comprobar('servidor: más de 20kb', 413, (await llamar('POST', '/api/competiciones', { nombre: 'a'.repeat(30000) })).codigo);
}

async function probarRutas() {
  const alta = await llamar('POST', '/api/registro', { nombre: 'Ana', email: 'ana@example.com', clave: 'clave1234' });
  comprobar('rutas: registro para tener sesión', 201, alta.codigo);
  const c = alta.cookie;
  const buena = { tipo: 'Hyrox', nombre: 'Carrera', fecha: FUTURO, categoria: 'Open', objetivo: 'Terminar' };
  const crear = (cambios) => llamar('POST', '/api/competiciones', { ...buena, ...cambios }, c);

  const primera = await crear({});
  comprobar('rutas: crear normal', 201, primera.codigo);
  comprobar('rutas: la primera queda activa', 1, primera.datos && primera.datos.activa);
  comprobar('rutas: nombre vacío', 400, (await crear({ nombre: '   ' })).codigo);
  comprobar('rutas: nombre de 101 letras', 400, (await crear({ nombre: 'a'.repeat(101) })).codigo);
  comprobar('rutas: 30 de febrero', 400, (await crear({ fecha: FUTURO.slice(0, 4) + '-02-30' })).codigo);
  comprobar('rutas: fecha pasada', 400, (await crear({ fecha: '2020-01-01' })).codigo);

  const segunda = await crear({ nombre: 'Segunda' });
  const id2 = segunda.datos && segunda.datos.id;
  comprobar('rutas: activar la segunda', 200, (await llamar('PUT', '/api/competiciones/' + id2 + '/activa', undefined, c)).codigo);
  const lista = (await llamar('GET', '/api/competiciones', undefined, c)).datos;
  comprobar('rutas: solo queda activa la segunda', String(id2), lista.filter((x) => x.activa).map((x) => x.id).join(','));
  comprobar('rutas: activar id con letras', 404, (await llamar('PUT', '/api/competiciones/abc/activa', undefined, c)).codigo);

  const lista1 = await llamar('GET', '/api/competiciones/1/checklist', undefined, c);
  comprobar('rutas: la checklist tiene 8 elementos', 8, lista1.datos.elementos.length);
  comprobar('rutas: checklist con id negativo', 404, (await llamar('GET', '/api/competiciones/-1/checklist', undefined, c)).codigo);
  comprobar('rutas: marcar elemento', 200, (await llamar('PUT', '/api/checklist/1', { hecho: true }, c)).codigo);
  comprobar('rutas: el elemento queda guardado', 1, checklist[0].hecho);
  comprobar('rutas: hecho con texto', 400, (await llamar('PUT', '/api/checklist/1', { hecho: 'si' }, c)).codigo);
}

async function probarChecklist() {
  const datos = {
    competicion: { id: 1, nombre: 'Carrera', fecha: '2027-04-18' },
    elementos: [
      { id: 1, grupo: 'Material', texto: 'Zapatillas', hecho: 1 },
      { id: 2, grupo: 'Estrategia', texto: 'Ritmo', hecho: 0 }
    ]
  };
  const p = await abrirPagina('checklist', '?id=1', (ruta, o) => (o.method === 'PUT'
    ? { codigo: 500, datos: { error: 'Error de prueba' } } : { codigo: 200, datos }));
  comprobar('checklist: título normal', 'Carrera · 18 abr 2027', p.coger('competicion').textContent);
  comprobar('checklist: casilla marcada', true, p.coger('lista-material').children[0].children[1].checked);

  const casilla = p.coger('lista-estrategia').children[0].children[1];
  casilla.checked = true;
  casilla.eventos.change();
  await esperar(20);
  comprobar('checklist: si falla al guardar, se desmarca', false, casilla.checked);
  comprobar('checklist: si falla al guardar, avisa', 'Error de prueba', p.coger('error').textContent);

  for (const search of ['', '?id=0', '?id=-3', '?id=abc', '?id=1.5']) {
    const mala = await abrirPagina('checklist', search, () => ({ codigo: 200, datos }));
    comprobar('checklist: avisa y no pide nada con [' + search + ']', true,
      mala.coger('error').textContent !== '' && mala.peticiones.length === 0);
  }
}

async function probarCompeticiones() {
  const crearLista = () => [
    { id: 1, nombre: 'Uno', fecha: '2027-04-18', activa: 1 },
    { id: 2, nombre: 'Dos', fecha: '2027-05-20', activa: 0 }
  ];
  const lista = crearLista();
  const p = await abrirPagina('competiciones', '', (ruta, o) => {
    if (o.method === 'PUT') { lista[0].activa = 0; lista[1].activa = 1; return { codigo: 200, datos: { ok: true } }; }
    return { codigo: 200, datos: lista };
  });
  const tarjetas = () => p.coger('lista-competiciones').children;
  comprobar('competiciones: lista normal', 2, tarjetas().length);
  comprobar('competiciones: solo la no activa tiene botón', '1,2', tarjetas().map((t) => t.children.length).join(','));
  tarjetas()[1].children[1].eventos.click();
  await esperar(20);
  comprobar('competiciones: al activar cambia el botón', '2,1', tarjetas().map((t) => t.children.length).join(','));

  const vacia = await abrirPagina('competiciones', '', () => ({ codigo: 200, datos: [] }));
  comprobar('competiciones: lista vacía enseña el mensaje', false, vacia.coger('sin-competiciones').clases.has('oculto'));

  const falla = await abrirPagina('competiciones', '', (ruta, o) => (o.method === 'PUT'
    ? { codigo: 404, datos: { error: 'No existe' } } : { codigo: 200, datos: crearLista() }));
  const boton = falla.coger('lista-competiciones').children[1].children[1];
  boton.eventos.click();
  await esperar(20);
  comprobar('competiciones: si falla al activar, avisa', 'No existe', falla.coger('error').textContent);
  comprobar('competiciones: si falla, el botón vuelve a funcionar', false, boton.disabled);
}

async function enviarFormulario(responder) {
  const p = await abrirPagina('nueva-competicion', '', responder);
  p.coger('tipo').value = 'Hyrox';
  p.coger('nombre').value = '  Carrera  ';
  p.coger('fecha').value = FUTURO;
  p.coger('categoria').value = 'Open';
  p.coger('objetivo').value = 'Terminar';
  p.coger('form-competicion').eventos.submit({ preventDefault() {} });
  await esperar(20);
  return p;
}

async function probarNueva() {
  const bien = await enviarFormulario(() => ({ codigo: 201, datos: { id: 1 } }));
  const hoy = new Date();
  const dos = (n) => String(n).padStart(2, '0');
  comprobar('nueva: fecha mínima es hoy', hoy.getFullYear() + '-' + dos(hoy.getMonth() + 1) + '-' + dos(hoy.getDate()), bien.coger('fecha').min);
  comprobar('nueva: al guardar vuelve a la lista', 'competiciones.html', bien.window.location.href);
  comprobar('nueva: quita espacios del nombre', 'Carrera', JSON.parse(bien.peticiones[0].body).nombre);

  const mal = await enviarFormulario(() => ({ codigo: 400, datos: { error: 'La fecha no es válida' } }));
  comprobar('nueva: enseña el error del servidor', 'La fecha no es válida', mal.coger('error').textContent);
  comprobar('nueva: tras el error se puede repetir', false, mal.coger('boton-guardar-competicion').disabled);

  const sinRed = await enviarFormulario(() => { throw new Error('sin red'); });
  comprobar('nueva: sin conexión', 'No se ha podido conectar con el servidor', sinRed.coger('error').textContent);
}

async function main() {
  process.env.SECRETO_SESION = 'secreto-de-prueba';
  process.env.PUERTO = String(PUERTO);
  require(path.join(RAIZ, 'servidor', 'servidor.js'));
  await esperar(1000);
  await probarServidor();
  await probarRutas();
  await probarChecklist();
  await probarCompeticiones();
  await probarNueva();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('La prueba se ha parado:', error);
    process.exit(1);
  });

// Prueba los archivos de publico/js con una página y un servidor falsos
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CARPETA = path.join(__dirname, '..', 'publico', 'js');
let bien = 0;
let mal = 0;

function comprobar(caso, esperado, obtenido) {
  const e = JSON.stringify(esperado);
  const o = JSON.stringify(obtenido);
  const ok = e === o;
  if (ok) bien++; else mal++;
  console.log((ok ? 'BIEN' : 'MAL') + ' | ' + caso + ' | esperado: ' + e + ' | obtenido: ' + o);
}

function esperar() {
  return new Promise(function (r) { setTimeout(r, 20); });
}

function elemento(datos) {
  const el = {
    textContent: '', value: '', disabled: false, checked: false, eventos: {},
    addEventListener: function (tipo, f) { el.eventos[tipo] = f; }
  };
  return Object.assign(el, datos);
}

function formulario(campos) {
  const f = elemento({ elements: {}, boton: elemento(), interruptores: [] });
  for (const c of campos) {
    f.elements[c] = elemento({ name: c });
    f[c] = f.elements[c];
  }
  f.querySelector = function () { return f.boton; };
  f.querySelectorAll = function () { return f.interruptores; };
  return f;
}

// Respuesta falsa del servidor. Con json undefined, el contenido no es JSON
function resp(status, json) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    json: async function () {
      if (json === undefined) throw new Error('no es JSON');
      return json;
    }
  };
}

function crearPagina(nombre, ids, respuesta) {
  const p = { ids: ids, error: elemento(), respuesta: respuesta, llamadas: [] };
  p.window = { location: { pathname: '/' + nombre, href: '' } };
  p.ctx = vm.createContext({
    window: p.window,
    console: console,
    document: {
      getElementById: function (id) { return ids[id] || null; },
      querySelector: function () { return p.error; }
    },
    fetch: async function (ruta, opciones) {
      p.llamadas.push({ ruta: ruta, metodo: opciones.method, cuerpo: opciones.body });
      if (p.respuesta === 'sin conexion') throw new Error('fallo de red');
      return p.respuesta;
    }
  });
  return p;
}

function cargar(p, archivo) {
  vm.runInContext(fs.readFileSync(path.join(CARPETA, archivo), 'utf8'), p.ctx, { filename: archivo });
}

async function lanzar(el, tipo) {
  let evitado = false;
  el.eventos[tipo]({ preventDefault: function () { evitado = true; } });
  await esperar();
  return evitado;
}

async function mensajeDe(promesa) {
  try { await promesa; return 'sin error'; } catch (e) { return e.message; }
}

async function probarComun() {
  const p = crearPagina('dashboard.html', {}, resp(200, { a: 1 }));
  cargar(p, 'comun.js');
  comprobar('fechaBonita normal', '18 abr 2027', p.ctx.fechaBonita('2027-04-18'));
  comprobar('pedir normal', { a: 1 }, await p.ctx.pedir('/api/x'));
  p.respuesta = resp(500);
  comprobar('pedir con error que no es JSON', 'Ha ocurrido un error', await mensajeDe(p.ctx.pedir('/api/x')));
  p.respuesta = 'sin conexion';
  comprobar('pedir sin conexión', 'No se ha podido conectar con el servidor', await mensajeDe(p.ctx.pedir('/api/x')));
  p.respuesta = resp(401, { error: 'Sin sesión' });
  await mensajeDe(p.ctx.pedir('/api/x'));
  comprobar('pedir con 401 lleva a login', 'login.html', p.window.location.href);
  vm.runInContext('Date = class { getDay() { return 0; } }', p.ctx);
  comprobar('diaHoy en domingo', 7, p.ctx.diaHoy());
  // No se sabe qué debería salir, así que solo se enseña
  console.log('SOLO VER | fechaBonita vacía | ' + p.ctx.fechaBonita(''));
  console.log('SOLO VER | fechaBonita con mes 13 | ' + p.ctx.fechaBonita('2027-13-01'));
}

async function probarLogin() {
  function nueva(respuesta) {
    const f = formulario(['email', 'clave']);
    const p = crearPagina('login.html', { 'form-login': f }, respuesta);
    cargar(p, 'comun.js');
    cargar(p, 'login.js');
    p.f = f;
    return p;
  }
  let p = nueva(resp(200, {}));
  p.f.email.value = '  ana@example.com ';
  p.f.clave.value = ' clave 1 ';
  const evitado = await lanzar(p.f, 'submit');
  comprobar('login no recarga la página', true, evitado);
  comprobar('login quita espacios al email y no a la clave', { email: 'ana@example.com', clave: ' clave 1 ' }, JSON.parse(p.llamadas[0].cuerpo));
  comprobar('login correcto va a dashboard', 'dashboard.html', p.window.location.href);
  p = nueva(resp(401, { error: 'Datos incorrectos' }));
  await lanzar(p.f, 'submit');
  comprobar('login con 401: error, botón activo y sin redirigir', ['Datos incorrectos', false, ''], [p.error.textContent, p.f.boton.disabled, p.window.location.href]);
  p = nueva('sin conexion');
  await lanzar(p.f, 'submit');
  comprobar('login sin conexión: error y botón activo', ['No se ha podido conectar con el servidor', false], [p.error.textContent, p.f.boton.disabled]);
}

async function probarNotificaciones() {
  async function nueva(respuesta) {
    const f = formulario([]);
    const boton = elemento({ textContent: 'Guardar cambios' });
    f.interruptores = [elemento({ name: 'aviso1' }), elemento({ name: 'aviso2' })];
    const p = crearPagina('notificaciones.html', { 'form-avisos': f, 'boton-guardar-avisos': boton }, respuesta);
    cargar(p, 'comun.js');
    cargar(p, 'notificaciones.js');
    await esperar();
    p.f = f;
    p.boton = boton;
    p.marcados = function () { return f.interruptores.map(function (i) { return i.checked; }); };
    return p;
  }
  let p = await nueva(resp(200, { aviso1: true, aviso2: false }));
  comprobar('avisos se cargan y se desbloquean', [[true, false], false], [p.marcados(), p.boton.disabled]);
  p.f.interruptores[1].checked = true;
  p.respuesta = resp(200, { aviso1: true, aviso2: true });
  await lanzar(p.f, 'change');
  comprobar('avisos: envía los datos con PUT', ['PUT', { aviso1: true, aviso2: true }], [p.llamadas[1].metodo, JSON.parse(p.llamadas[1].cuerpo)]);
  comprobar('avisos: guardado correcto', ['Cambios guardados', false], [p.boton.textContent, p.boton.disabled]);
  p.f.interruptores[0].checked = false;
  p.respuesta = resp(500, { error: 'No se pudo guardar' });
  await lanzar(p.f, 'submit');
  comprobar('avisos: si falla, vuelven a como estaban', [[true, true], 'No se pudo guardar', 'Guardar cambios', false], [p.marcados(), p.error.textContent, p.boton.textContent, p.boton.disabled]);
  p = await nueva('sin conexion');
  comprobar('avisos: si no cargan, sigue bloqueado con error', [true, 'No se ha podido conectar con el servidor'], [p.boton.disabled, p.error.textContent]);
}

async function probarPerfil() {
  async function nueva(respuesta) {
    const ids = {
      'form-perfil': formulario(['nombre', 'nivel']),
      'form-borrar': formulario(['clave'])
    };
    for (const id of ['boton-guardar-perfil', 'boton-cerrar-sesion', 'boton-confirmar-borrar', 'avatar-perfil', 'nombre-perfil', 'error-perfil', 'error-borrar']) {
      ids[id] = elemento();
    }
    const p = crearPagina('perfil.html', ids, respuesta);
    cargar(p, 'comun.js');
    cargar(p, 'perfil.js');
    await esperar();
    return p;
  }
  const ana = { nombre: 'ana', nivel: 'medio' };
  let p = await nueva(resp(200, ana));
  let i = p.ids;
  comprobar('perfil se carga', ['A', 'ana', 'medio', false], [i['avatar-perfil'].textContent, i['nombre-perfil'].textContent, i['form-perfil'].nivel.value, i['boton-guardar-perfil'].disabled]);
  i['form-perfil'].nombre.value = '  luis ';
  p.respuesta = resp(200, { nombre: 'luis', nivel: 'medio' });
  await lanzar(i['form-perfil'], 'submit');
  comprobar('perfil se guarda sin espacios', [{ nombre: 'luis', nivel: 'medio' }, 'luis', 'Cambios guardados'], [JSON.parse(p.llamadas[1].cuerpo), i['nombre-perfil'].textContent, i['boton-guardar-perfil'].textContent]);
  i['form-perfil'].nombre.value = '';
  p.respuesta = resp(400, { error: 'Falta el nombre' });
  await lanzar(i['form-perfil'], 'submit');
  comprobar('perfil con nombre vacío rechazado por el servidor', ['Falta el nombre', 'luis', 'Guardar cambios', false], [i['error-perfil'].textContent, i['nombre-perfil'].textContent, i['boton-guardar-perfil'].textContent, i['boton-guardar-perfil'].disabled]);
  p.respuesta = resp(400, { error: 'Clave incorrecta' });
  await lanzar(i['form-borrar'], 'submit');
  comprobar('borrar cuenta con error', ['Clave incorrecta', false, ''], [i['error-borrar'].textContent, i['boton-confirmar-borrar'].disabled, p.window.location.href]);
  p.respuesta = resp(200, {});
  await lanzar(i['boton-cerrar-sesion'], 'click');
  comprobar('cerrar sesión va a login', ['/api/logout', 'login.html'], [p.llamadas[p.llamadas.length - 1].ruta, p.window.location.href]);
}

async function probarRegistro() {
  function nueva(respuesta, clave, clave2) {
    const f = formulario(['nombre', 'email', 'clave', 'clave2']);
    f.nombre.value = ' Ana ';
    f.email.value = ' ana@example.com ';
    f.clave.value = clave;
    f.clave2.value = clave2;
    const p = crearPagina('registro.html', { 'form-registro': f }, respuesta);
    cargar(p, 'comun.js');
    cargar(p, 'registro.js');
    p.f = f;
    return p;
  }
  let p = nueva(resp(200, {}), 'abc12345', 'abc12345');
  await lanzar(p.f, 'submit');
  comprobar('registro envía los datos sin espacios', { nombre: 'Ana', email: 'ana@example.com', clave: 'abc12345' }, JSON.parse(p.llamadas[0].cuerpo));
  comprobar('registro correcto va a dashboard', 'dashboard.html', p.window.location.href);
  p = nueva(resp(200, {}), 'abc12345', 'otra');
  await lanzar(p.f, 'submit');
  comprobar('registro con claves distintas no llama al servidor', ['Las contraseñas no son iguales', 0, false], [p.error.textContent, p.llamadas.length, p.f.boton.disabled]);
  p = nueva(resp(400, { error: 'Falta la clave' }), '', '');
  await lanzar(p.f, 'submit');
  comprobar('registro con claves vacías rechazado por el servidor', ['Falta la clave', false, ''], [p.error.textContent, p.f.boton.disabled, p.window.location.href]);
  p = nueva('sin conexion', 'abc12345', 'abc12345');
  await lanzar(p.f, 'submit');
  comprobar('registro sin conexión', ['No se ha podido conectar con el servidor', false], [p.error.textContent, p.f.boton.disabled]);
}

async function main() {
  const pruebas = [['comun.js', probarComun], ['login.js', probarLogin], ['notificaciones.js', probarNotificaciones], ['perfil.js', probarPerfil], ['registro.js', probarRegistro]];
  for (const [nombre, prueba] of pruebas) {
    console.log('--- ' + nombre + ' ---');
    try {
      await prueba();
    } catch (e) {
      mal++;
      console.log('MAL | la prueba se ha parado | ' + e.stack);
    }
  }
  console.log('TOTAL: ' + bien + ' bien, ' + mal + ' mal');
}

main();

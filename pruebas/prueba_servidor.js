// Prueba los 4 archivos de servidor/ con una base de datos simulada
const path = require('path');
const { createRequire } = require('module');

const CARPETA = path.join(__dirname, '..', 'servidor');
const RUTA_CONEXION = path.join(CARPETA, 'conexion.js');
const PUERTO = 3987;
const URL_BASE = 'http://127.0.0.1:' + PUERTO;

// Se cambia createPool para no tocar la base de datos real
const mysql = createRequire(RUTA_CONEXION)('mysql2/promise');
const usuarios = [];
let opciones = null;

async function execute(sql, datos) {
  if (sql.startsWith('INSERT INTO usuarios')) {
    if (usuarios.some((u) => u.email === datos[1])) {
      const error = new Error('Email repetido');
      error.code = 'ER_DUP_ENTRY';
      throw error;
    }
    const id = usuarios.length + 1;
    usuarios.push({ id, nombre: datos[0], email: datos[1], clave_hash: datos[2], nivel: 'Principiante' });
    return [{ insertId: id }];
  }
  if (sql.startsWith('INSERT INTO avisos')) return [{}];
  if (sql.includes('FROM usuarios WHERE email')) {
    return [usuarios.filter((u) => u.email === datos[0])];
  }
  if (sql.startsWith('SELECT id, nombre')) {
    return [usuarios.filter((u) => u.id === datos[0]).map((u) => ({ id: u.id, nombre: u.nombre, email: u.email, nivel: u.nivel }))];
  }
  throw new Error('Consulta no simulada: ' + sql);
}

const nada = async () => {};
mysql.createPool = (datos) => {
  opciones = datos;
  return {
    execute,
    getConnection: async () => ({ execute, beginTransaction: nada, commit: nada, rollback: nada, release() {} })
  };
};

function comprobar(caso, esperado, obtenido) {
  const bien = esperado === obtenido;
  console.log((bien ? 'BIEN' : 'FALLO') + ' | ' + caso + ' | esperado: ' + esperado + ' | ha salido: ' + obtenido);
}

function cargarConexion(servidor, puerto) {
  process.env.DB_SERVIDOR = servidor;
  process.env.DB_PUERTO = puerto;
  delete require.cache[require.resolve(RUTA_CONEXION)];
  require(RUTA_CONEXION);
  return opciones;
}

function probarSesion(caso, req, esperado) {
  const exigirSesion = require(path.join(CARPETA, 'sesion.js'));
  let resultado = 'nada';
  const res = {
    status(codigo) { resultado = codigo; return this; },
    json() { return this; }
  };
  exigirSesion(req, res, () => { resultado = 'pasa'; });
  comprobar('sesion: ' + caso, esperado, resultado);
}

async function pedir(metodo, ruta, cuerpo, cookie) {
  const cabeceras = { 'Content-Type': 'application/json' };
  if (cookie) cabeceras.Cookie = cookie;
  const body = cuerpo === undefined || typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
  const respuesta = await fetch(URL_BASE + ruta, { method: metodo, headers: cabeceras, body });
  const texto = await respuesta.text();
  console.log('   respuesta: ' + texto.slice(0, 150));
  return { codigo: respuesta.status, cookie: (respuesta.headers.get('set-cookie') || '').split(';')[0] };
}

async function main() {
  comprobar('conexion: puerto normal', 3307, cargarConexion('127.0.0.1', '3307').port);
  comprobar('conexion: puerto vacío', 3306, cargarConexion('127.0.0.1', '').port);
  comprobar('conexion: puerto con letras', 3306, cargarConexion('127.0.0.1', 'abc').port);
  comprobar('conexion: servidor remoto sin clave pública', undefined, cargarConexion('192.0.2.1', '3306').allowPublicKeyRetrieval);
  comprobar('conexion: servidor local con clave pública', true, cargarConexion('localhost', '3306').allowPublicKeyRetrieval);

  probarSesion('usuario normal', { session: { usuarioId: 5 } }, 'pasa');
  probarSesion('sin sesión', {}, 401);
  probarSesion('sesión vacía', { session: {} }, 401);
  probarSesion('usuario cero', { session: { usuarioId: 0 } }, 401);
  probarSesion('usuario null', { session: { usuarioId: null } }, 401);

  process.env.SECRETO_SESION = 'secreto-de-prueba';
  process.env.PUERTO = String(PUERTO);
  require(path.join(CARPETA, 'servidor.js'));
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const ana = { nombre: 'Ana', email: 'ana@example.com', clave: 'clave1234' };
  const alta = await pedir('POST', '/api/registro', ana);
  comprobar('usuarios: registro normal', 201, alta.codigo);
  comprobar('usuarios: registro vacío', 400, (await pedir('POST', '/api/registro', {})).codigo);
  comprobar('usuarios: email repetido', 409, (await pedir('POST', '/api/registro', ana)).codigo);
  comprobar('usuarios: nombre que es un número', 400, (await pedir('POST', '/api/registro', { ...ana, nombre: -5 })).codigo);
  comprobar('usuarios: clave de 74 bytes', 400, (await pedir('POST', '/api/registro', { ...ana, clave: 'ñ'.repeat(37) })).codigo);
  comprobar('usuarios: login correcto', 200, (await pedir('POST', '/api/login', ana)).codigo);
  comprobar('usuarios: login con clave mala', 401, (await pedir('POST', '/api/login', { ...ana, clave: 'otraclave' })).codigo);

  comprobar('servidor: perfil con sesión', 200, (await pedir('GET', '/api/yo', undefined, alta.cookie)).codigo);
  comprobar('servidor: perfil sin sesión', 401, (await pedir('GET', '/api/yo')).codigo);
  comprobar('servidor: ruta que no existe', 404, (await pedir('GET', '/api/nada')).codigo);
  comprobar('servidor: JSON roto', 400, (await pedir('POST', '/api/login', '{roto')).codigo);
  comprobar('servidor: más de 20kb', 413, (await pedir('POST', '/api/login', { email: 'a'.repeat(30000) })).codigo);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('La prueba se ha parado:', error);
    process.exit(1);
  });

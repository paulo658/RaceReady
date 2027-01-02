// Rutas de usuarios: registro, login, logout, perfil y avisos
const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const conexion = require('../conexion');
const exigirSesion = require('../sesion');

// ---------- VARIABLES ----------

const COSTE_HASH = 12;
const NIVELES = ['Principiante', 'Intermedio', 'Avanzado'];
const AVISOS = ['recordatorio', 'plan_nuevo', 'cambios_plan', 'competicion', 'record_personal'];
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ERROR_LOGIN = 'Email o contraseña incorrectos';
const ERROR_SESION = 'Tienes que iniciar sesión';

// ---------- OBJETOS ----------

const rutas = express.Router();

// Cada ruta tiene su propio contador de intentos
const limiteLogin = crearLimite();
const limiteRegistro = crearLimite();

// ---------- FUNCIONES ----------

// Máximo 10 intentos cada 15 minutos
function crearLimite() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiados intentos. Espera 15 minutos y vuelve a probar' }
  });
}

// Quita los espacios de los lados. Si no es un texto, devuelve ''
function limpiarTexto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function limpiarEmail(valor) {
  return limpiarTexto(valor).toLowerCase();
}

function nombreValido(nombre) {
  return nombre.length >= 1 && nombre.length <= 80;
}

function emailValido(email) {
  return email.length <= 150 && FORMATO_EMAIL.test(email);
}

// bcrypt solo usa los primeros 72 bytes, y letras como la ñ ocupan 2.
// Por eso el máximo se mide en bytes
function claveValida(clave) {
  return typeof clave === 'string' && clave.length >= 8 && Buffer.byteLength(clave) <= 72;
}

// Devuelve el texto del error, o null si todo está bien
function validarRegistro(nombre, email, clave) {
  if (!nombreValido(nombre)) return 'El nombre debe tener entre 1 y 80 caracteres';
  if (!emailValido(email)) return 'El email no es válido';
  if (!claveValida(clave)) return 'La contraseña debe tener entre 8 y 72 caracteres';
  return null;
}

// Cambia el identificador de la sesión y guarda en ella al usuario
function iniciarSesion(req, usuarioId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.usuarioId = usuarioId;
      resolve();
    });
  });
}

function cerrarSesion(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) return reject(error);
      resolve();
    });
  });
}

// Datos públicos del usuario, sin clave_hash
async function buscarUsuario(id) {
  const [filas] = await conexion.execute(
    'SELECT id, nombre, email, nivel FROM usuarios WHERE id = ?',
    [id]
  );
  return filas[0] || null;
}

// Crea el usuario y sus avisos: o se guardan los dos o ninguno
async function crearUsuario(nombre, email, claveHash) {
  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();
    const [resultado] = await con.execute(
      'INSERT INTO usuarios (nombre, email, clave_hash) VALUES (?, ?, ?)',
      [nombre, email, claveHash]
    );
    await con.execute('INSERT INTO avisos (usuario_id) VALUES (?)', [resultado.insertId]);
    await con.commit();
    return resultado.insertId;
  } catch (error) {
    await con.rollback();
    throw error;
  } finally {
    con.release();
  }
}

// MySQL devuelve 0 o 1, y aquí se pasa a false o true
async function buscarAvisos(usuarioId) {
  const [filas] = await conexion.execute(
    'SELECT recordatorio, plan_nuevo, cambios_plan, competicion, record_personal FROM avisos WHERE usuario_id = ?',
    [usuarioId]
  );
  if (filas.length === 0) return null;

  const avisos = {};
  for (const aviso of AVISOS) {
    avisos[aviso] = Boolean(filas[0][aviso]);
  }
  return avisos;
}

// POST /api/registro
async function registrar(req, res, next) {
  try {
    const datos = req.body || {};
    const nombre = limpiarTexto(datos.nombre);
    const email = limpiarEmail(datos.email);
    const mensaje = validarRegistro(nombre, email, datos.clave);
    if (mensaje) return res.status(400).json({ error: mensaje });

    const claveHash = await bcrypt.hash(datos.clave, COSTE_HASH);
    const id = await crearUsuario(nombre, email, claveHash);
    await iniciarSesion(req, id);
    res.status(201).json(await buscarUsuario(id));
  } catch (error) {
    // El email es UNIQUE en la tabla: MySQL avisa si está repetido
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
    }
    next(error);
  }
}

// POST /api/login
async function entrar(req, res, next) {
  try {
    const datos = req.body || {};
    const email = limpiarEmail(datos.email);
    if (!emailValido(email) || !claveValida(datos.clave)) {
      return res.status(401).json({ error: ERROR_LOGIN });
    }

    const [filas] = await conexion.execute(
      'SELECT id, clave_hash FROM usuarios WHERE email = ?',
      [email]
    );
    const correcta = filas.length > 0 && await bcrypt.compare(datos.clave, filas[0].clave_hash);
    if (!correcta) return res.status(401).json({ error: ERROR_LOGIN });

    await iniciarSesion(req, filas[0].id);
    res.json(await buscarUsuario(filas[0].id));
  } catch (error) {
    next(error);
  }
}

// POST /api/logout
async function salir(req, res, next) {
  try {
    await cerrarSesion(req);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// GET /api/yo
async function verPerfil(req, res, next) {
  try {
    const usuario = await buscarUsuario(req.session.usuarioId);
    // Puede pasar si la cuenta se borró desde otro dispositivo
    if (!usuario) return res.status(401).json({ error: ERROR_SESION });
    res.json(usuario);
  } catch (error) {
    next(error);
  }
}

// PUT /api/yo
async function cambiarPerfil(req, res, next) {
  try {
    const datos = req.body || {};
    const nombre = limpiarTexto(datos.nombre);
    if (!nombreValido(nombre)) {
      return res.status(400).json({ error: 'El nombre debe tener entre 1 y 80 caracteres' });
    }
    if (!NIVELES.includes(datos.nivel)) {
      return res.status(400).json({ error: 'El nivel no es válido' });
    }

    await conexion.execute(
      'UPDATE usuarios SET nombre = ?, nivel = ? WHERE id = ?',
      [nombre, datos.nivel, req.session.usuarioId]
    );
    const usuario = await buscarUsuario(req.session.usuarioId);
    if (!usuario) return res.status(401).json({ error: ERROR_SESION });
    res.json(usuario);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/yo
async function borrarCuenta(req, res, next) {
  try {
    const { clave } = req.body || {};
    const id = req.session.usuarioId;
    const [filas] = await conexion.execute('SELECT clave_hash FROM usuarios WHERE id = ?', [id]);
    if (filas.length === 0) return res.status(401).json({ error: ERROR_SESION });

    const correcta = claveValida(clave) && await bcrypt.compare(clave, filas[0].clave_hash);
    // 403 y no 401, porque la sesión sí está iniciada
    if (!correcta) return res.status(403).json({ error: 'La contraseña no es correcta' });

    // Sus planes, marcas, avisos... se borran en cascada
    await conexion.execute('DELETE FROM usuarios WHERE id = ?', [id]);
    await cerrarSesion(req);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// GET /api/avisos
async function verAvisos(req, res, next) {
  try {
    const avisos = await buscarAvisos(req.session.usuarioId);
    if (!avisos) return res.status(404).json({ error: 'No se han encontrado tus avisos' });
    res.json(avisos);
  } catch (error) {
    next(error);
  }
}

// PUT /api/avisos
async function cambiarAvisos(req, res, next) {
  try {
    const datos = req.body || {};
    const valores = AVISOS.map((aviso) => datos[aviso]);
    if (!valores.every((valor) => typeof valor === 'boolean')) {
      return res.status(400).json({ error: 'Cada aviso tiene que estar activado o desactivado' });
    }

    await conexion.execute(
      'UPDATE avisos SET recordatorio = ?, plan_nuevo = ?, cambios_plan = ?, competicion = ?, record_personal = ? WHERE usuario_id = ?',
      [...valores, req.session.usuarioId]
    );
    const avisos = await buscarAvisos(req.session.usuarioId);
    if (!avisos) return res.status(404).json({ error: 'No se han encontrado tus avisos' });
    res.json(avisos);
  } catch (error) {
    next(error);
  }
}

// ---------- MAIN ----------

// servidor.js pone /api delante de todas estas rutas
rutas.post('/registro', limiteRegistro, registrar);
rutas.post('/login', limiteLogin, entrar);
rutas.post('/logout', exigirSesion, salir);
rutas.get('/yo', exigirSesion, verPerfil);
rutas.put('/yo', exigirSesion, cambiarPerfil);
rutas.delete('/yo', exigirSesion, borrarCuenta);
rutas.get('/avisos', exigirSesion, verAvisos);
rutas.put('/avisos', exigirSesion, cambiarAvisos);

module.exports = rutas;

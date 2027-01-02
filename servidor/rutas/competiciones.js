// Rutas de las competiciones y de su checklist
const express = require('express');
const conexion = require('../conexion');
const exigirSesion = require('../sesion');

// ---------- VARIABLES ----------

const TIPOS = ['Hyrox', 'CrossFit', 'DEKA'];
const CATEGORIAS = ['Open', 'Pro', 'Dobles', 'Relevos'];
const OBJETIVOS = ['Terminar', 'Mejorar mi tiempo', 'Competir'];
const FORMATO_FECHA = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/; // AAAA-MM-DD
const ERROR_SESION = 'Tienes que iniciar sesión';
const ERROR_COMPETICION = 'No se ha encontrado esa competición';

// Los ocho elementos que tiene cada competición nueva
const ELEMENTOS = [
  { grupo: 'Material', texto: 'Zapatillas' },
  { grupo: 'Material', texto: 'Ropa técnica' },
  { grupo: 'Material', texto: 'Magnesio' },
  { grupo: 'Nutrición', texto: 'Gel / barritas' },
  { grupo: 'Nutrición', texto: 'Hidratación' },
  { grupo: 'Nutrición', texto: 'Comida previa' },
  { grupo: 'Estrategia', texto: 'Plan de carrera' },
  { grupo: 'Estrategia', texto: 'Ritmo' }
];

// ---------- OBJETOS ----------

const rutas = express.Router();

// ---------- FUNCIONES ----------

// Quita los espacios de los lados. Si no es un texto, devuelve ''
function limpiarTexto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

// Comprueba que el día existe. Por ejemplo, el 30 de febrero no vale
function fechaValida(fecha) {
  if (!FORMATO_FECHA.test(fecha)) return false;
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const prueba = new Date(Date.UTC(anio, mes - 1, dia));
  return prueba.getUTCFullYear() === anio
    && prueba.getUTCMonth() === mes - 1
    && prueba.getUTCDate() === dia;
}

// Fecha de hoy como AAAA-MM-DD, con la hora de este ordenador
function fechaHoy() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

// Devuelve el texto del error, o null si todo está bien
function validarCompeticion(datos) {
  if (!TIPOS.includes(datos.tipo)) return 'El tipo no es válido';
  if (datos.nombre.length < 1 || datos.nombre.length > 100) {
    return 'El nombre debe tener entre 1 y 100 caracteres';
  }
  if (!fechaValida(datos.fecha)) return 'La fecha no es válida';
  // Con el formato AAAA-MM-DD, las fechas se pueden comparar como texto
  if (datos.fecha < fechaHoy()) return 'La fecha no puede estar en el pasado';
  if (!CATEGORIAS.includes(datos.categoria)) return 'La categoría no es válida';
  if (!OBJETIVOS.includes(datos.objetivo)) return 'El objetivo no es válido';
  return null;
}

// Busca una competición, pero solo si es de este usuario
async function buscarCompeticion(id, usuarioId) {
  if (!Number.isInteger(id)) return null;
  const [filas] = await conexion.execute(
    `SELECT id, tipo, nombre, fecha, categoria, objetivo, activa
     FROM competiciones WHERE id = ? AND usuario_id = ?`,
    [id, usuarioId]
  );
  return filas[0] || null;
}

// FOR UPDATE hace esperar a otra petición igual, para que no queden dos activas.
// Devuelve false si el usuario ya no existe
async function bloquearUsuario(con, usuarioId) {
  const [usuarios] = await con.execute('SELECT id FROM usuarios WHERE id = ? FOR UPDATE', [usuarioId]);
  return usuarios.length > 0;
}

async function crearChecklist(con, competicionId) {
  for (const elemento of ELEMENTOS) {
    await con.execute(
      'INSERT INTO checklist (competicion_id, grupo, texto) VALUES (?, ?, ?)',
      [competicionId, elemento.grupo, elemento.texto]
    );
  }
}

// Guarda la competición y su checklist, o no guarda nada.
// Devuelve el id nuevo, o null si el usuario ya no existe
async function guardarCompeticion(usuarioId, datos) {
  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();
    if (!await bloquearUsuario(con, usuarioId)) {
      await con.rollback();
      return null;
    }

    // La primera competición queda activa
    const [anteriores] = await con.execute(
      'SELECT id FROM competiciones WHERE usuario_id = ? LIMIT 1',
      [usuarioId]
    );
    const activa = anteriores.length === 0 ? 1 : 0;

    const [resultado] = await con.execute(
      `INSERT INTO competiciones (usuario_id, tipo, nombre, fecha, categoria, objetivo, activa)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [usuarioId, datos.tipo, datos.nombre, datos.fecha, datos.categoria, datos.objetivo, activa]
    );
    await crearChecklist(con, resultado.insertId);
    await con.commit();
    return resultado.insertId;
  } catch (error) {
    await con.rollback();
    throw error;
  } finally {
    con.release();
  }
}

// Deja activa solo una competición. Devuelve false si no es de este usuario
async function dejarActiva(id, usuarioId) {
  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();
    await bloquearUsuario(con, usuarioId);
    const [filas] = await con.execute(
      'SELECT id FROM competiciones WHERE id = ? AND usuario_id = ?',
      [id, usuarioId]
    );
    if (filas.length === 0) {
      await con.rollback();
      return false;
    }

    await con.execute('UPDATE competiciones SET activa = FALSE WHERE usuario_id = ?', [usuarioId]);
    await con.execute(
      'UPDATE competiciones SET activa = TRUE WHERE id = ? AND usuario_id = ?',
      [id, usuarioId]
    );
    await con.commit();
    return true;
  } catch (error) {
    await con.rollback();
    throw error;
  } finally {
    con.release();
  }
}

// Dice si el elemento está en una competición de este usuario
async function esElementoDelUsuario(id, usuarioId) {
  if (!Number.isInteger(id)) return false;
  const [filas] = await conexion.execute(
    `SELECT ch.id FROM checklist ch
     JOIN competiciones c ON c.id = ch.competicion_id
     WHERE ch.id = ? AND c.usuario_id = ?`,
    [id, usuarioId]
  );
  return filas.length > 0;
}

// GET /api/competiciones
async function verCompeticiones(req, res, next) {
  try {
    const [filas] = await conexion.execute(
      `SELECT id, tipo, nombre, fecha, categoria, objetivo, activa
       FROM competiciones WHERE usuario_id = ? ORDER BY fecha, id`,
      [req.session.usuarioId]
    );
    res.json(filas);
  } catch (error) {
    next(error);
  }
}

// POST /api/competiciones
async function crearCompeticion(req, res, next) {
  try {
    const datos = { ...req.body };
    datos.nombre = limpiarTexto(datos.nombre);
    datos.fecha = limpiarTexto(datos.fecha);
    const mensaje = validarCompeticion(datos);
    if (mensaje) return res.status(400).json({ error: mensaje });

    const id = await guardarCompeticion(req.session.usuarioId, datos);
    // Puede pasar si la cuenta se borró desde otro dispositivo
    if (id === null) return res.status(401).json({ error: ERROR_SESION });
    res.status(201).json(await buscarCompeticion(id, req.session.usuarioId));
  } catch (error) {
    next(error);
  }
}

// PUT /api/competiciones/:id/activa
async function activarCompeticion(req, res, next) {
  try {
    const id = Number(req.params.id);
    const activada = Number.isInteger(id) && await dejarActiva(id, req.session.usuarioId);
    if (!activada) return res.status(404).json({ error: ERROR_COMPETICION });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// GET /api/competiciones/:id/checklist
async function verChecklist(req, res, next) {
  try {
    const competicion = await buscarCompeticion(Number(req.params.id), req.session.usuarioId);
    if (!competicion) return res.status(404).json({ error: ERROR_COMPETICION });

    const [elementos] = await conexion.execute(
      'SELECT id, grupo, texto, hecho FROM checklist WHERE competicion_id = ? ORDER BY id',
      [competicion.id]
    );
    res.json({ competicion, elementos });
  } catch (error) {
    next(error);
  }
}

// PUT /api/checklist/:id
async function cambiarElemento(req, res, next) {
  try {
    const { hecho } = req.body || {};
    if (typeof hecho !== 'boolean') {
      return res.status(400).json({ error: 'Indica si el elemento está hecho o no' });
    }

    const id = Number(req.params.id);
    if (!await esElementoDelUsuario(id, req.session.usuarioId)) {
      return res.status(404).json({ error: 'No se ha encontrado ese elemento en tu checklist' });
    }

    await conexion.execute('UPDATE checklist SET hecho = ? WHERE id = ?', [hecho ? 1 : 0, id]);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// ---------- MAIN ----------

// servidor.js pone /api delante de todas estas rutas
rutas.get('/competiciones', exigirSesion, verCompeticiones);
rutas.post('/competiciones', exigirSesion, crearCompeticion);
rutas.put('/competiciones/:id/activa', exigirSesion, activarCompeticion);
rutas.get('/competiciones/:id/checklist', exigirSesion, verChecklist);
rutas.put('/checklist/:id', exigirSesion, cambiarElemento);

module.exports = rutas;

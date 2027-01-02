// Rutas del plan de entrenamiento: ejercicios, plan activo, crear plan y modificar un ejercicio
const express = require('express');
const conexion = require('../conexion');
const exigirSesion = require('../sesion');

// ---------- VARIABLES ----------

const CATEGORIAS = ['Fuerza', 'Halterofilia', 'Gimnástico', 'Cardio', 'Metcon', 'Core', 'Movilidad'];
const OBJETIVOS = ['Preparar una competición', 'Mejorar fuerza', 'Mejorar resistencia'];
const SEMANAS = [4, 8, 12];
const DESCANSO = 'Descanso';
const FORMATO_CANTIDAD = /^[0-9]+(-[0-9]+)?$/; // '10' o '6-8'
const ERROR_SESION = 'Tienes que iniciar sesión';

// ---------- OBJETOS ----------

const rutas = express.Router();

// ---------- FUNCIONES ----------

// Quita los espacios de los lados. Si no es un texto, devuelve ''
function limpiarTexto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function enteroEntre(valor, minimo, maximo) {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

// El peso es opcional: null significa sin peso
function pesoValido(peso) {
  return peso === null || (Number.isFinite(peso) && peso >= 0 && peso <= 9999.9);
}

// Devuelve el texto del error, o null si todo está bien
function validarPlan(nombre, objetivo, semanas) {
  if (nombre.length < 1 || nombre.length > 100) return 'El nombre debe tener entre 1 y 100 caracteres';
  if (!OBJETIVOS.includes(objetivo)) return 'El objetivo no es válido';
  if (!SEMANAS.includes(semanas)) return 'La duración debe ser de 4, 8 o 12 semanas';
  return null;
}

// Devuelve el texto del error, o null si todo está bien
function validarCambios(datos) {
  if (!enteroEntre(datos.ejercicio_id, 1, 2147483647)) return 'Elige un ejercicio';
  if (!enteroEntre(datos.series, 1, 20)) return 'Las series deben ser un número entre 1 y 20';
  if (datos.cantidad.length > 20 || !FORMATO_CANTIDAD.test(datos.cantidad)) {
    return 'La cantidad debe ser un número, como 10, o un rango, como 6-8';
  }
  if (!pesoValido(datos.peso_kg)) return 'El peso debe estar entre 0 y 9999,9 kg';
  if (!enteroEntre(datos.dia, 1, 7)) return 'El día no es válido';
  return null;
}

// Devuelve los ejercicios de un plan, cada uno con el id de su sesión
async function buscarEjerciciosDelPlan(planId) {
  const [filas] = await conexion.execute(
    `SELECT se.id, se.sesion_id, se.ejercicio_id, e.nombre, e.medida,
            se.series, se.cantidad, se.peso_kg, se.nota
     FROM sesion_ejercicios se
     JOIN sesiones s ON s.id = se.sesion_id
     JOIN ejercicios e ON e.id = se.ejercicio_id
     WHERE s.plan_id = ?
     ORDER BY s.dia, se.orden, se.id`,
    [planId]
  );
  return filas;
}

// MySQL devuelve los DECIMAL como texto, y aquí el peso se pasa a número
function prepararEjercicio(fila) {
  const { sesion_id, ...ejercicio } = fila;
  ejercicio.peso_kg = fila.peso_kg === null ? null : Number(fila.peso_kg);
  return ejercicio;
}

// Plan activo con sus 7 días y los ejercicios de cada día, o null
async function buscarPlanActivo(usuarioId) {
  const [planes] = await conexion.execute(
    `SELECT id, nombre, objetivo, semanas, fecha_inicio FROM planes
     WHERE usuario_id = ? AND activo = TRUE ORDER BY id DESC LIMIT 1`,
    [usuarioId]
  );
  if (planes.length === 0) return null;

  const plan = planes[0];
  const [sesiones] = await conexion.execute(
    'SELECT id, dia, tipo, minutos FROM sesiones WHERE plan_id = ? ORDER BY dia',
    [plan.id]
  );
  const ejercicios = await buscarEjerciciosDelPlan(plan.id);

  for (const sesion of sesiones) {
    sesion.ejercicios = ejercicios
      .filter((ejercicio) => ejercicio.sesion_id === sesion.id)
      .map(prepararEjercicio);
  }
  plan.sesiones = sesiones;
  return plan;
}

// Copia las sesiones y los ejercicios de la plantilla al plan nuevo
async function copiarPlantilla(con, planId) {
  const [plantillas] = await con.execute(
    'SELECT id FROM planes WHERE usuario_id IS NULL ORDER BY id LIMIT 1'
  );
  if (plantillas.length === 0) throw new Error('Falta el plan plantilla en la base de datos');
  const plantillaId = plantillas[0].id;

  await con.execute(
    `INSERT INTO sesiones (plan_id, dia, tipo, minutos)
     SELECT ?, dia, tipo, minutos FROM sesiones WHERE plan_id = ?`,
    [planId, plantillaId]
  );
  // Cada ejercicio va a la sesión nueva que tiene el mismo día
  await con.execute(
    `INSERT INTO sesion_ejercicios (sesion_id, ejercicio_id, orden, series, cantidad, peso_kg, nota)
     SELECT nueva.id, se.ejercicio_id, se.orden, se.series, se.cantidad, se.peso_kg, se.nota
     FROM sesion_ejercicios se
     JOIN sesiones vieja ON vieja.id = se.sesion_id
     JOIN sesiones nueva ON nueva.dia = vieja.dia AND nueva.plan_id = ?
     WHERE vieja.plan_id = ?`,
    [planId, plantillaId]
  );
}

// Crea el plan entero o no guarda nada. Devuelve false si el usuario ya no existe
async function guardarPlan(usuarioId, nombre, objetivo, semanas) {
  const con = await conexion.getConnection();
  try {
    await con.beginTransaction();
    // FOR UPDATE hace esperar a otra petición igual, para que no queden dos planes activos
    const [usuarios] = await con.execute('SELECT id FROM usuarios WHERE id = ? FOR UPDATE', [usuarioId]);
    if (usuarios.length === 0) {
      await con.rollback();
      return false;
    }

    await con.execute('UPDATE planes SET activo = FALSE WHERE usuario_id = ?', [usuarioId]);
    const [resultado] = await con.execute(
      `INSERT INTO planes (usuario_id, nombre, objetivo, semanas, activo, fecha_inicio)
       VALUES (?, ?, ?, ?, TRUE, CURDATE())`,
      [usuarioId, nombre, objetivo, semanas]
    );
    await copiarPlantilla(con, resultado.insertId);
    await con.commit();
    return true;
  } catch (error) {
    await con.rollback();
    throw error;
  } finally {
    con.release();
  }
}

// Busca un ejercicio del plan, pero solo si es de este usuario
async function buscarEjercicioDelUsuario(id, usuarioId) {
  const [filas] = await conexion.execute(
    `SELECT se.id, se.sesion_id, se.orden, s.plan_id, s.dia
     FROM sesion_ejercicios se
     JOIN sesiones s ON s.id = se.sesion_id
     JOIN planes p ON p.id = s.plan_id
     WHERE se.id = ? AND p.usuario_id = ?`,
    [id, usuarioId]
  );
  return filas[0] || null;
}

async function existeEjercicio(id) {
  const [filas] = await conexion.execute('SELECT id FROM ejercicios WHERE id = ?', [id]);
  return filas.length > 0;
}

// Dice en qué sesión y en qué orden queda el ejercicio.
// Devuelve null si ese día es de descanso
async function buscarDestino(actual, dia) {
  if (actual.dia === dia) return { sesionId: actual.sesion_id, orden: actual.orden };

  const [sesiones] = await conexion.execute(
    'SELECT id, tipo FROM sesiones WHERE plan_id = ? AND dia = ?',
    [actual.plan_id, dia]
  );
  if (sesiones.length === 0 || sesiones[0].tipo === DESCANSO) return null;

  // Al cambiar de día se pone el último
  const [filas] = await conexion.execute(
    'SELECT COALESCE(MAX(orden), 0) + 1 AS siguiente FROM sesion_ejercicios WHERE sesion_id = ?',
    [sesiones[0].id]
  );
  return { sesionId: sesiones[0].id, orden: Number(filas[0].siguiente) };
}

// GET /api/ejercicios
async function verEjercicios(req, res, next) {
  try {
    const { categoria } = req.query;
    if (categoria !== undefined && !CATEGORIAS.includes(categoria)) {
      return res.status(400).json({ error: 'La categoría no es válida' });
    }

    const filtro = categoria ? 'WHERE categoria = ?' : '';
    const [filas] = await conexion.execute(
      `SELECT id, nombre, disciplina, categoria, nivel, medida, material, descripcion
       FROM ejercicios ${filtro} ORDER BY categoria, nombre`,
      categoria ? [categoria] : []
    );
    res.json(filas);
  } catch (error) {
    next(error);
  }
}

// GET /api/plan
async function verPlan(req, res, next) {
  try {
    res.json(await buscarPlanActivo(req.session.usuarioId));
  } catch (error) {
    next(error);
  }
}

// POST /api/planes
async function crearPlan(req, res, next) {
  try {
    const datos = req.body || {};
    const nombre = limpiarTexto(datos.nombre);
    const mensaje = validarPlan(nombre, datos.objetivo, datos.semanas);
    if (mensaje) return res.status(400).json({ error: mensaje });

    const creado = await guardarPlan(req.session.usuarioId, nombre, datos.objetivo, datos.semanas);
    // Puede pasar si la cuenta se borró desde otro dispositivo
    if (!creado) return res.status(401).json({ error: ERROR_SESION });
    res.status(201).json(await buscarPlanActivo(req.session.usuarioId));
  } catch (error) {
    next(error);
  }
}

// PUT /api/sesion-ejercicios/:id
async function modificarEjercicio(req, res, next) {
  try {
    const datos = { ...req.body };
    datos.cantidad = limpiarTexto(datos.cantidad);
    if (datos.peso_kg === undefined) datos.peso_kg = null;
    const mensaje = validarCambios(datos);
    if (mensaje) return res.status(400).json({ error: mensaje });

    const id = Number(req.params.id);
    const actual = Number.isInteger(id)
      ? await buscarEjercicioDelUsuario(id, req.session.usuarioId)
      : null;
    if (!actual) return res.status(404).json({ error: 'No se ha encontrado ese ejercicio en tu plan' });

    if (!await existeEjercicio(datos.ejercicio_id)) {
      return res.status(400).json({ error: 'El ejercicio elegido no existe' });
    }
    const destino = await buscarDestino(actual, datos.dia);
    if (!destino) {
      return res.status(400).json({ error: 'No puedes mover un ejercicio a un día de descanso' });
    }

    await conexion.execute(
      `UPDATE sesion_ejercicios
       SET sesion_id = ?, ejercicio_id = ?, orden = ?, series = ?, cantidad = ?, peso_kg = ?
       WHERE id = ?`,
      [destino.sesionId, datos.ejercicio_id, destino.orden, datos.series, datos.cantidad, datos.peso_kg, actual.id]
    );
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// ---------- MAIN ----------

// servidor.js pone /api delante de todas estas rutas
rutas.get('/ejercicios', exigirSesion, verEjercicios);
rutas.get('/plan', exigirSesion, verPlan);
rutas.post('/planes', exigirSesion, crearPlan);
rutas.put('/sesion-ejercicios/:id', exigirSesion, modificarEjercicio);

module.exports = rutas;

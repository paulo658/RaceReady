// Rutas de los entrenamientos hechos y del resumen del dashboard
const express = require('express');
const conexion = require('../conexion');
const exigirSesion = require('../sesion');

// ---------- VARIABLES ----------

const MAXIMO_ID = 2147483647; // el número más grande que cabe en un INT
const MAXIMO_SEGUNDOS = 21600; // 6 horas
const DESCANSO = 'Descanso';
const ERROR_SESION = 'Tienes que iniciar sesión';

// ---------- OBJETOS ----------

const rutas = express.Router();

// ---------- FUNCIONES ----------

function enteroEntre(valor, minimo, maximo) {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

// Devuelve el texto del error, o null si todo está bien
function validarEntrenamiento(datos) {
  if (!enteroEntre(datos.sesion_id, 1, MAXIMO_ID)) return 'La sesión no es válida';
  if (!enteroEntre(datos.segundos, 1, MAXIMO_SEGUNDOS)) {
    return 'La duración debe estar entre 1 segundo y 6 horas';
  }
  return null;
}

// Busca una sesión, pero solo si es de un plan de este usuario
async function buscarSesionDelUsuario(id, usuarioId) {
  const [filas] = await conexion.execute(
    `SELECT s.id, s.tipo FROM sesiones s
     JOIN planes p ON p.id = s.plan_id
     WHERE s.id = ? AND p.usuario_id = ?`,
    [id, usuarioId]
  );
  return filas[0] || null;
}

async function buscarUsuario(id) {
  const [filas] = await conexion.execute('SELECT nombre, nivel FROM usuarios WHERE id = ?', [id]);
  return filas[0] || null;
}

// Competición activa con los días que faltan, o null
async function buscarCompeticionActiva(usuarioId) {
  const [filas] = await conexion.execute(
    `SELECT id, tipo, nombre, fecha, categoria, objetivo,
            DATEDIFF(fecha, CURDATE()) AS dias_restantes
     FROM competiciones
     WHERE usuario_id = ? AND activa = TRUE ORDER BY id DESC LIMIT 1`,
    [usuarioId]
  );
  return filas[0] || null;
}

// Sesiones del plan activo que no son Descanso. La primera es la más cercana desde hoy.
// WEEKDAY() da 0 el lunes. Si ya no quedan esta semana, sigue por el lunes siguiente
async function buscarSesionesDesdeHoy(usuarioId) {
  const [planes] = await conexion.execute(
    'SELECT id FROM planes WHERE usuario_id = ? AND activo = TRUE ORDER BY id DESC LIMIT 1',
    [usuarioId]
  );
  if (planes.length === 0) return [];

  const [sesiones] = await conexion.execute(
    `SELECT id, dia, tipo, minutos FROM sesiones
     WHERE plan_id = ? AND tipo <> ?
     ORDER BY (dia + 6 - WEEKDAY(CURDATE())) % 7`,
    [planes[0].id, DESCANSO]
  );
  return sesiones;
}

// Días de esta semana, de lunes a domingo, con algún entrenamiento hecho
async function contarDiasEntrenados(usuarioId) {
  const [filas] = await conexion.execute(
    `SELECT COUNT(DISTINCT DATE(fecha)) AS dias FROM entrenamientos
     WHERE usuario_id = ?
       AND fecha >= CURDATE() - INTERVAL WEEKDAY(CURDATE()) DAY
       AND fecha < CURDATE() - INTERVAL WEEKDAY(CURDATE()) DAY + INTERVAL 7 DAY`,
    [usuarioId]
  );
  return Number(filas[0].dias);
}

// Sin sesiones devuelve 0, para no dividir entre cero
function calcularPorcentaje(hechos, total) {
  if (total === 0) return 0;
  return Math.min(100, Math.round(hechos / total * 100));
}

// POST /api/entrenamientos
async function guardarEntrenamiento(req, res, next) {
  try {
    const datos = req.body || {};
    const mensaje = validarEntrenamiento(datos);
    if (mensaje) return res.status(400).json({ error: mensaje });

    const usuarioId = req.session.usuarioId;
    const sesion = await buscarSesionDelUsuario(datos.sesion_id, usuarioId);
    if (!sesion) return res.status(404).json({ error: 'No se ha encontrado esa sesión en tu plan' });

    // El tipo se copia para no perderlo si se borra el plan
    const [resultado] = await conexion.execute(
      'INSERT INTO entrenamientos (usuario_id, sesion_id, tipo, segundos) VALUES (?, ?, ?, ?)',
      [usuarioId, sesion.id, sesion.tipo, datos.segundos]
    );
    res.status(201).json({
      id: resultado.insertId,
      sesion_id: sesion.id,
      tipo: sesion.tipo,
      segundos: datos.segundos
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/entrenamientos
async function verEntrenamientos(req, res, next) {
  try {
    const [filas] = await conexion.execute(
      `SELECT id, sesion_id, tipo, fecha, segundos FROM entrenamientos
       WHERE usuario_id = ? ORDER BY fecha DESC, id DESC`,
      [req.session.usuarioId]
    );
    res.json(filas);
  } catch (error) {
    next(error);
  }
}

// GET /api/resumen
async function verResumen(req, res, next) {
  try {
    const usuarioId = req.session.usuarioId;
    const usuario = await buscarUsuario(usuarioId);
    // Puede pasar si la cuenta se borró desde otro dispositivo
    if (!usuario) return res.status(401).json({ error: ERROR_SESION });

    const activa = await buscarCompeticionActiva(usuarioId);
    const sesiones = await buscarSesionesDesdeHoy(usuarioId);
    const hechos = await contarDiasEntrenados(usuarioId);

    // Los días restantes van fuera de la competición
    let competicion = null;
    let diasRestantes = null;
    if (activa) {
      const { dias_restantes, ...datosCompeticion } = activa;
      competicion = datosCompeticion;
      diasRestantes = dias_restantes;
    }

    res.json({
      nombre: usuario.nombre,
      nivel: usuario.nivel,
      competicion,
      dias_restantes: diasRestantes,
      proximo: sesiones[0] || null,
      porcentaje: calcularPorcentaje(hechos, sesiones.length)
    });
  } catch (error) {
    next(error);
  }
}

// ---------- MAIN ----------

// servidor.js pone /api delante de todas estas rutas
rutas.post('/entrenamientos', exigirSesion, guardarEntrenamiento);
rutas.get('/entrenamientos', exigirSesion, verEntrenamientos);
rutas.get('/resumen', exigirSesion, verResumen);

module.exports = rutas;

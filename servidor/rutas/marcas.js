// Rutas de las marcas: los tiempos de la prueba de nivel
const express = require('express');
const conexion = require('../conexion');
const exigirSesion = require('../sesion');

// ---------- VARIABLES ----------

const MAXIMO_ID = 2147483647; // el número más grande que cabe en un INT
const MAXIMO_METROS = 50000;
const MAXIMO_SEGUNDOS = 21600; // 6 horas
const MAXIMO_MESES = 120;
const MEDIDA = 'metros';

// ---------- OBJETOS ----------

const rutas = express.Router();

// ---------- FUNCIONES ----------

function enteroEntre(valor, minimo, maximo) {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

// Los filtros de la URL llegan como texto.
// Devuelve null si no se ha puesto y NaN si no es un número entero
function leerFiltro(texto) {
  if (texto === undefined || texto === '') return null;
  if (typeof texto !== 'string' || !/^\d+$/.test(texto)) return NaN;
  return Number(texto);
}

// Devuelve el texto del error, o null si todo está bien
function validarMarca(datos) {
  if (!enteroEntre(datos.ejercicio_id, 1, MAXIMO_ID)) return 'El ejercicio no es válido';
  if (!enteroEntre(datos.metros, 1, MAXIMO_METROS)) {
    return 'La distancia debe estar entre 1 y 50000 metros';
  }
  if (!enteroEntre(datos.segundos, 1, MAXIMO_SEGUNDOS)) {
    return 'El tiempo debe estar entre 1 segundo y 6 horas';
  }
  return null;
}

function validarFiltros(ejercicioId, meses) {
  if (ejercicioId !== null && !enteroEntre(ejercicioId, 1, MAXIMO_ID)) {
    return 'El ejercicio no es válido';
  }
  if (meses !== null && !enteroEntre(meses, 1, MAXIMO_MESES)) {
    return 'El periodo no es válido';
  }
  return null;
}

// Solo valen los ejercicios que se miden en metros
async function esEjercicioDeMetros(id) {
  const [filas] = await conexion.execute(
    'SELECT id FROM ejercicios WHERE id = ? AND medida = ?',
    [id, MEDIDA]
  );
  return filas.length > 0;
}

// Mejor tiempo del usuario en esa distancia, o null si es la primera vez
async function buscarMejorTiempo(usuarioId, ejercicioId, metros) {
  const [filas] = await conexion.execute(
    `SELECT MIN(segundos) AS mejor FROM marcas
     WHERE usuario_id = ? AND ejercicio_id = ? AND metros = ?`,
    [usuarioId, ejercicioId, metros]
  );
  return filas[0].mejor;
}

// GET /api/marcas
async function verMarcas(req, res, next) {
  try {
    const ejercicioId = leerFiltro(req.query.ejercicio_id);
    const meses = leerFiltro(req.query.meses);
    const mensaje = validarFiltros(ejercicioId, meses);
    if (mensaje) return res.status(400).json({ error: mensaje });

    // Solo se añaden textos fijos: los datos van siempre con ?
    let consulta = `SELECT id, ejercicio_id, metros, segundos, fecha FROM marcas
                    WHERE usuario_id = ?`;
    const valores = [req.session.usuarioId];
    if (ejercicioId !== null) {
      consulta += ' AND ejercicio_id = ?';
      valores.push(ejercicioId);
    }
    if (meses !== null) {
      consulta += ' AND fecha >= CURDATE() - INTERVAL ? MONTH';
      valores.push(meses);
    }
    consulta += ' ORDER BY fecha, id';

    const [filas] = await conexion.execute(consulta, valores);
    res.json(filas);
  } catch (error) {
    next(error);
  }
}

// POST /api/marcas
async function guardarMarca(req, res, next) {
  try {
    const datos = req.body || {};
    const mensaje = validarMarca(datos);
    if (mensaje) return res.status(400).json({ error: mensaje });

    const { ejercicio_id, metros, segundos } = datos;
    if (!(await esEjercicioDeMetros(ejercicio_id))) {
      return res.status(400).json({ error: 'Ese ejercicio no se mide en metros' });
    }

    // El mejor tiempo se busca antes de guardar el nuevo
    const usuarioId = req.session.usuarioId;
    const mejor = await buscarMejorTiempo(usuarioId, ejercicio_id, metros);
    const [resultado] = await conexion.execute(
      'INSERT INTO marcas (usuario_id, ejercicio_id, metros, segundos) VALUES (?, ?, ?, ?)',
      [usuarioId, ejercicio_id, metros, segundos]
    );

    // La primera marca no supera a ninguna, así que no cuenta como mejora
    res.status(201).json({
      id: resultado.insertId,
      ejercicio_id,
      metros,
      segundos,
      mejora: mejor !== null && segundos < mejor
    });
  } catch (error) {
    next(error);
  }
}

// ---------- MAIN ----------

// servidor.js pone /api delante de todas estas rutas
rutas.get('/marcas', exigirSesion, verMarcas);
rutas.post('/marcas', exigirSesion, guardarMarca);

module.exports = rutas;

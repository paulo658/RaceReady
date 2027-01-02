// Conexión con MySQL. Los datos salen del archivo .env
const mysql = require('mysql2/promise');

// ---------- VARIABLES ----------

const servidor = process.env.DB_SERVIDOR;
const esLocal = servidor === '127.0.0.1' || servidor === 'localhost';

// ---------- OBJETOS ----------

const opciones = {
  host: servidor,
  port: Number(process.env.DB_PUERTO) || 3306,
  user: process.env.DB_USUARIO,
  password: process.env.DB_CLAVE,
  database: process.env.DB_NOMBRE,
  charset: 'utf8mb4',
  dateStrings: true // las fechas llegan como texto: AAAA-MM-DD
};

// MySQL 8 cifra la contraseña con una clave pública que pide al servidor.
// Aceptar esa clave sin comprobarla sería peligroso a través de una red,
// porque alguien en medio podría cambiarla por la suya.
// Aquí es seguro porque la base de datos está en este mismo ordenador
// (127.0.0.1) y los datos no salen de él. Por eso solo se activa en local.
if (esLocal) {
  opciones.allowPublicKeyRetrieval = true;
}

const conexion = mysql.createPool(opciones);

module.exports = conexion;

// Arranque del servidor de RaceReady
const path = require('path');
const express = require('express');
const session = require('express-session');
const rutasUsuarios = require('./rutas/usuarios');
const rutasPlan = require('./rutas/plan');
const rutasCompeticiones = require('./rutas/competiciones');
const rutasEntrenamientos = require('./rutas/entrenamientos');
const rutasMarcas = require('./rutas/marcas');

// ---------- VARIABLES ----------

const DIRECCION = '127.0.0.1'; // solo se puede entrar desde este ordenador
const PUERTO = Number(process.env.PUERTO) || 3000;
const SECRETO = process.env.SECRETO_SESION;
const CARPETA_PUBLICA = path.join(__dirname, '..', 'publico');

// ---------- OBJETOS ----------

const app = express();

// ---------- FUNCIONES ----------

// Prepara todo lo que pasa antes de llegar a las rutas
function configurar() {
  app.disable('x-powered-by'); // no decimos que usamos Express
  app.use(express.static(CARPETA_PUBLICA));
  app.use(express.json({ limit: '20kb' }));
  app.use(session({
    secret: SECRETO,
    resave: false,
    saveUninitialized: false, // sin login no se crea la cookie
    cookie: { httpOnly: true, sameSite: 'strict' }
  }));
}

function ponerRutas() {
  app.use('/api', rutasUsuarios);
  app.use('/api', rutasPlan);
  app.use('/api', rutasCompeticiones);
  app.use('/api', rutasEntrenamientos);
  app.use('/api', rutasMarcas);
  app.use('/api', rutaNoEncontrada);
  app.use(gestionarError); // siempre el último
}

// Si ninguna ruta de /api ha respondido, es que no existe
function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: 'Esa ruta no existe' });
}

// Único gestor de errores. Express lo reconoce porque tiene 4 parámetros
function gestionarError(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Has enviado demasiados datos' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Los datos enviados no son válidos' });
  }

  // El detalle se queda en la consola y al usuario le llega un texto general
  console.error(error);
  res.status(500).json({ error: 'Ha ocurrido un error' });
}

function main() {
  if (!SECRETO) {
    console.error('Falta SECRETO_SESION en el archivo .env. El servidor no arranca.');
    process.exit(1);
  }

  configurar();
  ponerRutas();
  app.listen(PUERTO, DIRECCION, (error) => {
    if (error) {
      console.error('No se ha podido arrancar el servidor:', error.message);
      process.exit(1);
    }
    console.log(`RaceReady funcionando en http://${DIRECCION}:${PUERTO}`);
  });
}

// ---------- MAIN ----------

main();

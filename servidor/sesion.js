// Comprueba que el usuario ha iniciado sesión

// ---------- FUNCIONES ----------

// Se pone delante de las rutas privadas. Si no hay usuario, responde 401
function exigirSesion(req, res, next) {
  if (!req.session || !req.session.usuarioId) {
    return res.status(401).json({ error: 'Tienes que iniciar sesión' });
  }
  next();
}

module.exports = exigirSesion;

// Funciones que usan todas las páginas

// ---------- VARIABLES ----------

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// En estas páginas un 401 no lleva a login.html
const PAGINAS_SIN_SESION = ['login.html', 'registro.html'];

// ---------- FUNCIONES ----------

// Hace una petición a la API y devuelve la respuesta.
// Ejemplo: await pedir('/api/login', 'POST', { email, clave })
async function pedir(ruta, metodo = 'GET', datos) {
  const opciones = { method: metodo };
  if (datos !== undefined) {
    opciones.headers = { 'Content-Type': 'application/json' };
    opciones.body = JSON.stringify(datos);
  }

  const respuesta = await enviar(ruta, opciones);
  const contenido = await leerJson(respuesta);

  if (!respuesta.ok) {
    if (respuesta.status === 401 && !esPaginaSinSesion()) {
      window.location.href = 'login.html';
    }
    throw new Error(contenido?.error || 'Ha ocurrido un error');
  }
  return contenido;
}

// fetch solo falla si no hay conexión con el servidor
async function enviar(ruta, opciones) {
  try {
    return await fetch(ruta, opciones);
  } catch (error) {
    throw new Error('No se ha podido conectar con el servidor');
  }
}

// Si la respuesta no es JSON, devuelve null
async function leerJson(respuesta) {
  try {
    return await respuesta.json();
  } catch (error) {
    return null;
  }
}

function esPaginaSinSesion() {
  const pagina = window.location.pathname.split('/').pop();
  return PAGINAS_SIN_SESION.includes(pagina);
}

// "2027-04-18" pasa a "18 abr 2027".
// No se usa Date, porque según la zona horaria podría cambiar el día
function fechaBonita(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return `${dia} ${MESES[mes - 1]} ${anio}`;
}

// Devuelve de 1 (lunes) a 7 (domingo). getDay() da 0 el domingo
function diaHoy() {
  return new Date().getDay() || 7;
}

// Escribe el error en la página. Con '' se borra.
// Si hay varios mensajes de error, se puede decir el id de uno
function mostrarError(texto, id) {
  const mensaje = id ? document.getElementById(id) : document.querySelector('.mensaje-error');
  if (mensaje) mensaje.textContent = texto;
}

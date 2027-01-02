// Página Mis competiciones: enseña la lista y permite activar una

// ---------- VARIABLES ----------

const listaCompeticiones = document.getElementById('lista-competiciones');
const sinCompeticiones = document.getElementById('sin-competiciones');

// ---------- FUNCIONES ----------

// Crea una etiqueta con su clase y su texto
function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Crea el enlace que lleva a la checklist de la competición
function crearEnlace(competicion) {
  const enlace = crearElemento('a', 'fila');
  enlace.href = `checklist.html?id=${competicion.id}`;
  enlace.style.color = 'inherit';
  enlace.style.textDecoration = 'none';

  const fecha = fechaBonita(competicion.fecha);
  const textos = crearElemento('div');
  textos.append(
    crearElemento('h2', 'subtitulo', competicion.nombre),
    crearElemento('p', 'detalle', competicion.activa ? `${fecha} · Activa` : fecha)
  );

  const flecha = crearElemento('span', 'flecha', '›');
  flecha.setAttribute('aria-hidden', 'true');
  enlace.append(textos, flecha);
  return enlace;
}

function crearBotonActivar(competicion) {
  const boton = crearElemento('button', 'boton-azul', 'Activar');
  boton.type = 'button';
  boton.id = `activar-${competicion.id}`;
  boton.setAttribute('aria-label', `Activar ${competicion.nombre}`);
  boton.style.width = 'auto';
  boton.style.minHeight = '44px';
  boton.style.marginTop = '12px';
  boton.style.fontSize = '0.9rem';
  boton.addEventListener('click', () => activar(competicion.id, boton));
  return boton;
}

// El botón va fuera del enlace para que se pueda pulsar por separado
function crearTarjeta(competicion) {
  const tarjeta = crearElemento('article', 'tarjeta');
  tarjeta.id = `competicion-${competicion.id}`;
  tarjeta.append(crearEnlace(competicion));
  if (!competicion.activa) tarjeta.append(crearBotonActivar(competicion));
  return tarjeta;
}

// Si no hay competiciones, enseña el mensaje y el botón para añadir la primera
function pintarCompeticiones(competiciones) {
  sinCompeticiones.classList.toggle('oculto', competiciones.length > 0);
  listaCompeticiones.replaceChildren(...competiciones.map(crearTarjeta));
}

// Activa una competición y vuelve a pedir la lista
async function activar(id, boton) {
  mostrarError('');
  boton.disabled = true;
  try {
    await pedir(`/api/competiciones/${id}/activa`, 'PUT');
    pintarCompeticiones(await pedir('/api/competiciones'));
  } catch (error) {
    mostrarError(error.message);
    boton.disabled = false;
  }
}

async function main() {
  try {
    pintarCompeticiones(await pedir('/api/competiciones'));
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

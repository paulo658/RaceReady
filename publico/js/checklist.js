// Página de la checklist: enseña los elementos de una competición y guarda las casillas

// ---------- VARIABLES ----------

const idCompeticion = Number(new URLSearchParams(window.location.search).get('id'));
const textoCompeticion = document.getElementById('competicion');
const contenido = document.getElementById('contenido-checklist');

// ---------- OBJETOS ----------

// Cada grupo de la base de datos tiene su lista en la página
const LISTAS = {
  'Material': document.getElementById('lista-material'),
  'Nutrición': document.getElementById('lista-nutricion'),
  'Estrategia': document.getElementById('lista-estrategia')
};

// ---------- FUNCIONES ----------

// Crea la fila de un elemento, con su texto y su casilla
function crearFila(elemento) {
  const fila = document.createElement('label');
  fila.className = 'tarjeta fila';

  const texto = document.createElement('span');
  texto.textContent = elemento.texto;

  const casilla = document.createElement('input');
  casilla.type = 'checkbox';
  casilla.className = 'casilla';
  casilla.id = `elemento-${elemento.id}`;
  casilla.checked = Boolean(elemento.hecho); // MySQL devuelve 0 o 1
  casilla.addEventListener('change', () => guardarCasilla(elemento.id, casilla));

  fila.append(texto, casilla);
  return fila;
}

// Guarda la casilla al marcarla. Si falla, la deja como estaba
async function guardarCasilla(id, casilla) {
  mostrarError('');
  casilla.disabled = true; // evita otro cambio mientras se guarda
  try {
    await pedir(`/api/checklist/${id}`, 'PUT', { hecho: casilla.checked });
  } catch (error) {
    casilla.checked = !casilla.checked;
    mostrarError(error.message);
  } finally {
    casilla.disabled = false;
  }
}

function pintarChecklist({ competicion, elementos }) {
  textoCompeticion.textContent = `${competicion.nombre} · ${fechaBonita(competicion.fecha)}`;
  for (const grupo in LISTAS) {
    const delGrupo = elementos.filter((elemento) => elemento.grupo === grupo);
    LISTAS[grupo].replaceChildren(...delGrupo.map(crearFila));
  }
  contenido.classList.remove('oculto');
}

async function main() {
  // Sin un id correcto no se sabe qué competición enseñar
  if (!Number.isInteger(idCompeticion) || idCompeticion < 1) {
    mostrarError('Elige una competición de tu lista para ver su checklist');
    return;
  }
  try {
    pintarChecklist(await pedir(`/api/competiciones/${idCompeticion}/checklist`));
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

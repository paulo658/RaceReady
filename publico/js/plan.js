// Página del plan semanal: enseña los 7 días del plan activo

// ---------- VARIABLES ----------

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DESCANSO = 'Descanso';

const listaDias = document.getElementById('lista-dias');
const sinPlan = document.getElementById('sin-plan');

// ---------- FUNCIONES ----------

// Crea una etiqueta con su clase y su texto
function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Crea la tarjeta de un día. El día de descanso no es un enlace
function crearTarjeta(sesion) {
  const esDescanso = sesion.tipo === DESCANSO;
  const tarjeta = crearElemento(esDescanso ? 'div' : 'a', 'tarjeta fila');
  tarjeta.id = `dia-${sesion.dia}`;

  const textos = crearElemento('div');
  textos.append(
    crearElemento('h2', 'subtitulo', DIAS[sesion.dia - 1]),
    crearElemento('p', esDescanso ? 'detalle' : '', sesion.tipo)
  );
  tarjeta.append(textos);

  if (!esDescanso) {
    tarjeta.href = `entrenamiento.html?dia=${sesion.dia}`;
    const flecha = crearElemento('span', 'flecha', '›');
    flecha.setAttribute('aria-hidden', 'true');
    tarjeta.append(flecha);
  }
  return tarjeta;
}

// Si no hay plan, enseña el mensaje. El botón Crear plan se ve siempre
function pintarPlan(plan) {
  if (!plan) {
    sinPlan.classList.remove('oculto');
    return;
  }
  listaDias.replaceChildren(...plan.sesiones.map(crearTarjeta));
}

async function main() {
  try {
    pintarPlan(await pedir('/api/plan'));
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

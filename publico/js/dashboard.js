// Página de inicio: rellena las tarjetas con el resumen del usuario

// ---------- VARIABLES ----------

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const tarjetas = document.getElementById('tarjetas');
const tarjetaCompeticion = document.getElementById('tarjeta-competicion');
const tarjetaCuentaAtras = document.getElementById('tarjeta-cuenta-atras');
const tarjetaProximo = document.getElementById('tarjeta-proximo');

// ---------- FUNCIONES ----------

function escribir(id, texto) {
  document.getElementById(id).textContent = texto;
}

// La competición puede ser hoy o haber pasado ya
function textoDias(dias) {
  if (dias < 0) return 'Ya ha pasado';
  if (dias === 0) return '¡Es hoy!';
  return dias === 1 ? '1 día' : `${dias} días`;
}

// Sin competición, la tarjeta lleva a la página para crearla y no hay cuenta atrás
function pintarCompeticion(competicion, diasRestantes) {
  if (!competicion) {
    escribir('competicion-nombre', 'Todavía no tienes competición');
    escribir('competicion-fecha', 'Pulsa para añadir una');
    tarjetaCompeticion.href = 'nueva-competicion.html';
    tarjetaCuentaAtras.classList.add('oculto');
    return;
  }

  escribir('competicion-nombre', competicion.nombre);
  escribir('competicion-fecha', fechaBonita(competicion.fecha));
  escribir('dias-restantes', textoDias(diasRestantes));
}

// Sin plan, la tarjeta lleva a la página para crearlo
function pintarProximo(proximo) {
  if (!proximo) {
    escribir('proximo-entrenamiento', 'Todavía no tienes plan');
    escribir('proximo-detalle', 'Pulsa para crear uno');
    tarjetaProximo.href = 'crear-plan.html';
    return;
  }

  escribir('proximo-entrenamiento', `${DIAS[proximo.dia - 1]} · ${proximo.tipo}`);
  escribir('proximo-detalle', `${proximo.minutos} min`);
  tarjetaProximo.href = `entrenamiento.html?dia=${proximo.dia}`;
}

async function main() {
  try {
    const resumen = await pedir('/api/resumen');
    escribir('saludo', `Hola, ${resumen.nombre}`);
    pintarCompeticion(resumen.competicion, resumen.dias_restantes);
    pintarProximo(resumen.proximo);
    escribir('nivel-actual', resumen.nivel);
    escribir('porcentaje-progreso', `${resumen.porcentaje}%`);
    tarjetas.classList.remove('oculto');
  } catch (error) {
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

// Página del historial: lista de entrenamientos hechos y detalle de cada uno

// ---------- VARIABLES ----------

const pestanaHistorial = document.getElementById('pestana-historial');
const pestanaDetalle = document.getElementById('pestana-detalle');
const listaHistorial = document.getElementById('lista-historial');
const detalleWod = document.getElementById('detalle-wod');
const tarjetaDetalle = document.getElementById('tarjeta-detalle');
const sinElegir = document.getElementById('sin-elegir');
const mensaje = document.getElementById('mensaje');
const botonEmpezar = document.getElementById('boton-empezar');

// ---------- FUNCIONES ----------

// Crea una etiqueta con su clase y su texto
function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// La fecha llega como '2027-04-18 10:30:00' y aquí solo se usa el día
function textoFecha(fecha) {
  return fechaBonita(fecha.slice(0, 10));
}

// 2730 pasa a '45:30' y 3725 pasa a '1:02:05'
function textoDuracion(segundos) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor(segundos / 60) % 60;
  const resto = String(segundos % 60).padStart(2, '0');
  if (horas === 0) return `${minutos}:${resto}`;
  return `${horas}:${String(minutos).padStart(2, '0')}:${resto}`;
}

// Marca una pestaña como actual y enseña su contenido
function abrirPestana(pestana) {
  const esDetalle = pestana === pestanaDetalle;
  pestanaHistorial.classList.toggle('actual', !esDetalle);
  pestanaDetalle.classList.toggle('actual', esDetalle);
  listaHistorial.classList.toggle('oculto', esDetalle);
  detalleWod.classList.toggle('oculto', !esDetalle);
}

// Rellena el detalle con un entrenamiento y abre su pestaña
function verDetalle(entrenamiento) {
  document.getElementById('detalle-fecha').textContent = textoFecha(entrenamiento.fecha);
  document.getElementById('detalle-tipo').textContent = entrenamiento.tipo;
  document.getElementById('detalle-hora').textContent = entrenamiento.fecha.slice(11, 16);
  document.getElementById('detalle-tiempo').textContent = textoDuracion(entrenamiento.segundos);

  sinElegir.classList.add('oculto');
  tarjetaDetalle.classList.remove('oculto');
  abrirPestana(pestanaDetalle);
}

// Crea la tarjeta de un entrenamiento. Al pulsarla se abre el detalle
function crearTarjeta(entrenamiento) {
  const tarjeta = crearElemento('a', 'tarjeta fila');
  const textos = crearElemento('div');
  const flecha = crearElemento('span', 'flecha', '›');

  textos.append(
    crearElemento('h2', 'subtitulo', textoFecha(entrenamiento.fecha)),
    crearElemento('p', '', entrenamiento.tipo),
    crearElemento('p', 'detalle', `Duración: ${textoDuracion(entrenamiento.segundos)}`)
  );
  flecha.setAttribute('aria-hidden', 'true');

  tarjeta.href = '#';
  tarjeta.append(textos, flecha);
  tarjeta.addEventListener('click', (evento) => {
    evento.preventDefault(); // no cambia de página
    verDetalle(entrenamiento);
  });
  return tarjeta;
}

function pintarVacio() {
  mensaje.textContent = 'Todavía no has hecho ningún entrenamiento';
  sinElegir.classList.add('oculto');
  botonEmpezar.classList.remove('oculto');
}

async function main() {
  pestanaHistorial.addEventListener('click', () => abrirPestana(pestanaHistorial));
  pestanaDetalle.addEventListener('click', () => abrirPestana(pestanaDetalle));

  try {
    const entrenamientos = await pedir('/api/entrenamientos');
    if (entrenamientos.length === 0) {
      pintarVacio();
      return;
    }
    listaHistorial.replaceChildren(...entrenamientos.map(crearTarjeta));
  } catch (error) {
    sinElegir.classList.add('oculto');
    mostrarError(error.message);
  }
}

// ---------- MAIN ----------

main();

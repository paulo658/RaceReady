# RaceReady

Aplicación web para deportistas de CrossFit, Hyrox o DEKA que quieren mejorar sus entrenamientos y preparar competiciones. Está pensada primero para móvil.

## Estado actual

El proyecto está en desarrollo.

**Hecho:**

- Diseño de las pantallas.
- Hoja de estilos común.
- Base de datos con datos iniciales.
- API de usuarios: registro, inicio y cierre de sesión, perfil, borrado de cuenta y avisos.
- API del plan: lista de ejercicios, plan activo, crear un plan y modificar un ejercicio.
- API de competiciones: lista, crear, activar una y checklist.
- API de entrenamientos: guardar un entrenamiento hecho, historial y resumen para la página de inicio.
- API de marcas: guardar tiempos y verlos con filtros.
- JavaScript de todas las páginas que usan la API, incluidas las de progreso y prueba de nivel.
- Pruebas automáticas del servidor y del JavaScript del navegador, con datos simulados.

**Pendiente:**

- El envío de avisos: por ahora solo se guarda qué avisos quiere el usuario.
- La recuperación de contraseña: la página avisa de que estará disponible más adelante.
- Las imágenes `logo.svg`, `fondo-inicio.jpg` y `fondo-login.jpg`, que se usan en las páginas pero no están en `publico/img/`.

## Archivos

### Configuración y documentación

| Archivo | Qué hace |
|---|---|
| `PROYECTO.md` | Reglas del proyecto: tecnologías, diseño, páginas, API y seguridad |
| `package.json` | Dependencias y comando de arranque |
| `package-lock.json` | Versiones exactas de las dependencias |
| `.env.example` | Archivo de ejemplo para la configuración |
| `.env` | Configuración privada. No se debe compartir |
| `.gitignore` | Archivos que Git no debe subir |

### Servidor, base de datos y pruebas

| Archivo | Qué hace |
|---|---|
| `servidor/servidor.js` | Arranca el servidor, muestra las páginas y gestiona los errores |
| `servidor/conexion.js` | Crea la conexión con MySQL |
| `servidor/sesion.js` | Comprueba que el usuario ha iniciado sesión |
| `servidor/rutas/usuarios.js` | Rutas de registro, acceso, perfil y avisos |
| `servidor/rutas/plan.js` | Rutas de los ejercicios y del plan de entrenamiento |
| `servidor/rutas/competiciones.js` | Rutas de las competiciones y de su checklist |
| `servidor/rutas/entrenamientos.js` | Rutas de los entrenamientos hechos y del resumen de inicio |
| `servidor/rutas/marcas.js` | Rutas para guardar y ver los tiempos del usuario |
| `sql/raceready.sql` | Crea la base de datos y añade los datos iniciales |
| `pruebas/prueba_servidor.js` | Prueba el servidor sin tocar la base de datos real |
| `pruebas/prueba_publico_js.js` | Prueba archivos de `publico/js/` con una página y un servidor falsos |
| `pruebas/prueba_plan.js` | Prueba el servidor, las rutas del plan y las 4 páginas del plan y el entrenamiento |
| `pruebas/prueba_competiciones.js` | Prueba el servidor, las rutas de competiciones y sus 3 páginas |
| `pruebas/prueba_entrenamientos.js` | Prueba el servidor, las rutas de entrenamientos y las páginas de inicio, en entrenamiento e historial |
| `pruebas/prueba_marcas_progreso_nivel.js` | Prueba el servidor, las rutas de marcas y el JavaScript de progreso y prueba de nivel |

### Páginas

| Archivo | Qué hace |
|---|---|
| `publico/index.html` | Portada. Al pulsarla lleva a iniciar sesión |
| `publico/login.html` | Formulario para iniciar sesión |
| `publico/registro.html` | Formulario para crear una cuenta |
| `publico/recuperar.html` | Aviso de que la función aún no está disponible |
| `publico/dashboard.html` | Inicio: competición activa, cuenta atrás, próximo entrenamiento, nivel y progreso |
| `publico/plan.html` | Plan semanal, con una tarjeta por día |
| `publico/crear-plan.html` | Formulario para crear un plan: nombre, objetivo y duración |
| `publico/entrenamiento.html` | Entrenamiento de un día: tipo, duración y ejercicios con series y peso |
| `publico/modificar-entrenamiento.html` | Formulario con ejercicio, series, cantidad, peso y día |
| `publico/en-entrenamiento.html` | Cronómetro y casillas para marcar los ejercicios hechos |
| `publico/progreso.html` | Gráfica con los tiempos del usuario, con filtros por ejercicio y periodo |
| `publico/historial.html` | Lista de entrenamientos hechos y detalle de cada uno |
| `publico/competiciones.html` | Lista de competiciones, con la activa señalada |
| `publico/nueva-competicion.html` | Formulario para añadir una competición |
| `publico/checklist.html` | Lista de preparación de una competición: material, nutrición y estrategia |
| `publico/prueba-nivel.html` | Formulario para guardar tiempos de 1.000 m en SkiErg, remo y carrera |
| `publico/perfil.html` | Nombre, nivel, enlaces a otras pantallas, cerrar sesión y borrar la cuenta |
| `publico/notificaciones.html` | Interruptores para elegir los avisos |
| `publico/css/estilos.css` | Colores, botones, formularios, menú y demás estilos |
| `publico/img/` | Carpeta para las imágenes, ahora vacía |

### JavaScript del navegador

| Archivo | Qué hace |
|---|---|
| `publico/js/comun.js` | Funciones compartidas: peticiones a la API, fechas y mensajes de error |
| `publico/js/login.js` | Inicia sesión |
| `publico/js/registro.js` | Crea la cuenta y comprueba que las dos contraseñas coincidan |
| `publico/js/dashboard.js` | Rellena las tarjetas de inicio con el resumen del usuario |
| `publico/js/perfil.js` | Muestra y cambia el perfil, cierra la sesión y borra la cuenta |
| `publico/js/notificaciones.js` | Carga y guarda los avisos elegidos |
| `publico/js/plan.js` | Muestra los 7 días del plan activo |
| `publico/js/crear-plan.js` | Envía el formulario para crear un plan |
| `publico/js/entrenamiento.js` | Muestra la sesión de un día y sus ejercicios |
| `publico/js/modificar-entrenamiento.js` | Carga un ejercicio del plan y guarda sus cambios |
| `publico/js/en-entrenamiento.js` | Mueve el cronómetro, muestra los ejercicios del día y guarda el entrenamiento |
| `publico/js/historial.js` | Muestra los entrenamientos hechos y el detalle del elegido |
| `publico/js/progreso.js` | Pide los tiempos del usuario y dibuja la gráfica |
| `publico/js/prueba-nivel.js` | Comprueba y guarda los tiempos de la prueba de nivel |
| `publico/js/competiciones.js` | Muestra las competiciones y permite activar una |
| `publico/js/nueva-competicion.js` | Envía el formulario para añadir una competición |
| `publico/js/checklist.js` | Muestra la checklist de una competición y guarda las casillas |

## Cómo se ejecuta

Necesitas Node.js 20.6 o superior y MySQL.

### 1. Crear la base de datos

Importa `sql/raceready.sql` una sola vez en phpMyAdmin o MySQL Workbench. Para empezar de cero, borra la base de datos `raceready` y vuelve a importarlo.

### 2. Preparar la configuración

Crea un archivo `.env` en la carpeta principal con estas variables:

| Variable | Para qué sirve |
|---|---|
| `DB_SERVIDOR` | Dirección de MySQL |
| `DB_PUERTO` | Puerto de MySQL. Si falta, se usa 3306 |
| `DB_USUARIO` | Usuario de MySQL |
| `DB_CLAVE` | Contraseña de MySQL |
| `DB_NOMBRE` | Nombre de la base de datos |
| `SECRETO_SESION` | Texto secreto para firmar las sesiones. Es obligatorio |
| `PUERTO` | Puerto de la web. Si falta, se usa 3000 |

### 3. Arrancar el servidor

```bash
npm install
npm start
```

Abre `http://127.0.0.1:3000` en el navegador, o cambia el 3000 por tu puerto. Solo se puede entrar desde el mismo ordenador.

### Ver solo las pantallas

Para ver parte del diseño no hace falta instalar nada: abre `publico/index.html` o `publico/prueba-nivel.html` en el navegador. Sin el servidor solo se ven completas la portada, recuperar contraseña y prueba de nivel, aunque esta última no puede guardar los tiempos. Las demás páginas usan la API.

### Pasar las pruebas

Pruebas del servidor, del plan, de las competiciones, de los entrenamientos y de las marcas, después de `npm install`:

```bash
node pruebas/prueba_servidor.js
node pruebas/prueba_plan.js
node pruebas/prueba_competiciones.js
node pruebas/prueba_entrenamientos.js
node pruebas/prueba_marcas_progreso_nivel.js
```

En las cuatro primeras, cada caso muestra `BIEN` o `FALLO`. En la de entrenamientos, `NO TERMINADO` indica que un grupo de pruebas no se ha podido completar, y al final sale el número de fallos.

En la de marcas, cada caso muestra `OK` o `FALLO`. Si un grupo no se puede completar sale `NO SE HA PODIDO PROBAR`, que no se suma al número de fallos del final.

Prueba del JavaScript del navegador, que no necesita instalar dependencias:

```bash
node pruebas/prueba_publico_js.js
```

Cada caso muestra `BIEN` o `MAL`, y al final sale el total. Las líneas `SOLO VER` enseñan un resultado sin comprobarlo.

Ninguna de las seis necesita MySQL ni el archivo `.env`.

## Cómo funciona por dentro

### Servidor

Usa Node.js y Express. `servidor.js` muestra los archivos de `publico/` y envía las peticiones que empiezan por `/api` a los cinco archivos de `servidor/rutas/`. Si la ruta no existe, responde con un error 404. Las respuestas de la API son JSON.

**Usuarios:**

| Método | Ruta | Qué hace | Necesita sesión |
|---|---|---|---|
| POST | `/api/registro` | Crea la cuenta e inicia sesión | No |
| POST | `/api/login` | Inicia sesión | No |
| POST | `/api/logout` | Cierra la sesión | Sí |
| GET | `/api/yo` | Devuelve el perfil | Sí |
| PUT | `/api/yo` | Cambia el nombre y el nivel | Sí |
| DELETE | `/api/yo` | Borra la cuenta. Pide la contraseña | Sí |
| GET | `/api/avisos` | Devuelve los avisos elegidos | Sí |
| PUT | `/api/avisos` | Cambia los avisos | Sí |

**Plan:**

| Método | Ruta | Qué hace | Necesita sesión |
|---|---|---|---|
| GET | `/api/ejercicios` | Devuelve los ejercicios. Se pueden filtrar con `?categoria=` | Sí |
| GET | `/api/plan` | Devuelve el plan activo con sus días y ejercicios, o `null` si no hay | Sí |
| POST | `/api/planes` | Crea un plan y lo deja como activo | Sí |
| PUT | `/api/sesion-ejercicios/:id` | Cambia un ejercicio del plan o lo mueve de día | Sí |

**Competiciones:**

| Método | Ruta | Qué hace | Necesita sesión |
|---|---|---|---|
| GET | `/api/competiciones` | Devuelve las competiciones del usuario, ordenadas por fecha | Sí |
| POST | `/api/competiciones` | Crea una competición con su checklist | Sí |
| PUT | `/api/competiciones/:id/activa` | Deja activa solo esa competición | Sí |
| GET | `/api/competiciones/:id/checklist` | Devuelve la competición y los elementos de su checklist | Sí |
| PUT | `/api/checklist/:id` | Marca o desmarca un elemento | Sí |

**Entrenamientos:**

| Método | Ruta | Qué hace | Necesita sesión |
|---|---|---|---|
| POST | `/api/entrenamientos` | Guarda un entrenamiento hecho | Sí |
| GET | `/api/entrenamientos` | Devuelve los entrenamientos del usuario, primero los más nuevos | Sí |
| GET | `/api/resumen` | Devuelve los datos de la página de inicio | Sí |

**Marcas:**

| Método | Ruta | Qué hace | Necesita sesión |
|---|---|---|---|
| GET | `/api/marcas` | Devuelve los tiempos del usuario, primero los más antiguos. Se pueden filtrar con `?ejercicio_id=` y `?meses=` | Sí |
| POST | `/api/marcas` | Guarda un tiempo e indica si mejora el anterior | Sí |

**Crear un plan:** el plan nuevo copia los días y ejercicios de la plantilla, y los planes anteriores del usuario dejan de estar activos. Todo se guarda junto: si algo falla, no se guarda nada. Por ahora el objetivo y la duración se guardan, pero no cambian los ejercicios.

**Modificar un ejercicio:**

- Solo se pueden cambiar los ejercicios de los planes propios.
- Las series van de 1 a 20.
- La cantidad es un número, como `10`, o un rango, como `6-8`.
- El peso es opcional y va de 0 a 9999,9 kg.
- Al cambiar de día, el ejercicio se pone el último. No se puede mover a un día de descanso.

**Crear una competición:**

- El tipo puede ser Hyrox, CrossFit o DEKA.
- El nombre tiene entre 1 y 100 caracteres.
- La fecha debe existir y no puede estar en el pasado.
- La categoría puede ser Open, Pro, Dobles o Relevos.
- El objetivo puede ser Terminar, Mejorar mi tiempo o Competir.
- La primera competición del usuario queda activa. Las siguientes se activan a mano, y solo puede haber una activa.
- Se crea con una checklist de 8 elementos: 3 de material, 3 de nutrición y 2 de estrategia. Todo se guarda junto: si algo falla, no se guarda nada.

Cada usuario solo puede ver y cambiar sus propias competiciones y checklists.

**Guardar un entrenamiento:**

- La sesión tiene que ser de un plan del usuario.
- La duración va de 1 segundo a 6 horas.
- El tipo de sesión se copia en el historial, para no perderlo si se borra el plan.

**Resumen de inicio:**

- Incluye el nombre, el nivel, la competición activa y los días que faltan.
- El próximo entrenamiento es el más cercano desde hoy, sin contar los días de descanso. Si ya no quedan esta semana, sigue por la siguiente.
- El porcentaje compara los días entrenados esta semana, de lunes a domingo, con los días de entrenamiento del plan activo. No pasa de 100, y sin plan es 0.

**Guardar una marca:**

- Solo valen los ejercicios que se miden en metros.
- La distancia va de 1 a 50.000 metros.
- El tiempo va de 1 segundo a 6 horas.
- Cuenta como mejora si es más rápida que el mejor tiempo del usuario en el mismo ejercicio y distancia. La primera marca no cuenta como mejora.

Al ver las marcas, el filtro de meses va de 1 a 120. Cada usuario solo ve las suyas.

**Seguridad:**

- De la contraseña solo se guarda su hash, hecho con `bcryptjs`.
- El registro y el inicio de sesión admiten 10 intentos cada 15 minutos, con un contador para cada uno.
- Las rutas privadas responden con un error 401 si no hay sesión.
- Las consultas a MySQL separan los datos del texto SQL.
- Los datos JSON enviados no pueden pasar de 20 KB.
- Los detalles de los errores inesperados salen en la consola, no en la respuesta.

Las sesiones se guardan en la memoria del servidor, así que se pierden al reiniciarlo.

### Dependencias

- `express`: servidor web.
- `mysql2`: conexión con MySQL.
- `express-session`: sesiones de usuario.
- `bcryptjs`: hash de las contraseñas.
- `express-rate-limit`: límite de intentos de acceso.

### JavaScript del navegador

No usa librerías. Las páginas que usan la API necesitan `comun.js` y su propio archivo.

La función principal de `comun.js` es `pedir()`, que envía las peticiones a la API y devuelve la respuesta:

- Si algo falla, el mensaje de error se muestra en la página.
- Si no hay conexión con el servidor, también se avisa.
- Si la respuesta es un 401, lleva a `login.html`, salvo en las páginas de inicio de sesión y registro.

`comun.js` también tiene `fechaBonita()`, que pasa `2027-04-18` a `18 abr 2027`, y `diaHoy()`, que devuelve el día de 1 (lunes) a 7 (domingo).

Los botones se bloquean mientras se envían los datos, para no mandarlos dos veces.

### Páginas

Todas comparten `estilos.css`, que guarda los colores en variables y limita el ancho a 430px. Las pantallas principales tienen un menú fijo abajo con Inicio, Plan, Entreno, Progreso y Más.

**Acceso:** la portada lleva a `login.html`, y desde ahí se llega a `registro.html` y `recuperar.html`. Al iniciar sesión o crear una cuenta se pasa a `dashboard.html`. La contraseña del registro debe tener entre 8 y 72 caracteres, y las dos tienen que ser iguales.

**Inicio:** `dashboard.html` muestra el resumen del usuario. Si no hay competición activa, su tarjeta lleva a `nueva-competicion.html` y se oculta la cuenta atrás. Si no hay próximo entrenamiento, su tarjeta lleva a `crear-plan.html`.

**Plan:** `plan.html` muestra los 7 días del plan activo. Cada día lleva a su entrenamiento, menos los de descanso. Si no hay plan, sale un aviso. En `crear-plan.html` se elige el nombre, el objetivo (preparar una competición, mejorar fuerza o mejorar resistencia) y la duración (4, 8 o 12 semanas). Al guardar se vuelve a `plan.html`.

**Entrenamiento:** el recorrido es `dashboard.html` o `plan.html` → `entrenamiento.html` → `en-entrenamiento.html` → `historial.html`. El día se indica con `?dia=`, de 1 (lunes) a 7 (domingo). Si falta o no es válido, se usa el día de hoy. Los días de descanso no se pueden iniciar.

**En entrenamiento:** el cronómetro empieza al abrir la página. La hora de inicio se guarda en `sessionStorage`, así que sigue contando al recargar. Si pasaron más de 6 horas, empieza de nuevo. Las casillas de los ejercicios son solo una ayuda: no se guardan. Al finalizar se pide confirmación, se guarda el entrenamiento y se pasa al historial.

**Modificar entrenamiento:** se abre desde el enlace "Modificar" de cada ejercicio, que se indica con `?id=`. El formulario aparece con los datos actuales y la lista de ejercicios agrupada por categoría. Al guardar se vuelve al día en el que queda el ejercicio.

**Historial:** tiene dos pestañas, la lista y el detalle. Al pulsar un entrenamiento se abre su detalle, con la fecha, el tipo, la hora y la duración. Si no hay ninguno, sale un aviso con un botón para empezar.

**Progreso:** se elige un ejercicio (SkiErg, Remo o Carrera) y un periodo (último mes, últimos 3 meses o último año). La gráfica es un dibujo SVG hecho con los tiempos de 1.000 m del usuario y cambia con los filtros: si la línea baja, el tiempo mejora. Con una sola marca sale un punto sin línea. Si no hay ninguna, sale un aviso con un enlace a la prueba de nivel. También tiene un botón para ver el historial.

**Competiciones:** `competiciones.html` muestra una tarjeta por competición. Las que no están activas tienen un botón "Activar". Si no hay ninguna, sale un aviso con un botón para añadir la primera. En `nueva-competicion.html` el calendario no deja elegir días pasados, y al guardar se vuelve a la lista.

**Checklist:** se abre al pulsar una competición, que se indica con `?id=`. Si falta o no es válido, se pide elegir una competición de la lista. Cada casilla se guarda al marcarla o desmarcarla. Si el guardado falla, vuelve a como estaba.

**Prueba de nivel:** cada prueba tiene minutos y segundos, de 0 a 59. Hay que rellenar al menos una, y el tiempo no puede ser 0. Si solo se rellena una de las dos casillas, la otra cuenta como 0. Cada prueba se guarda por separado y se vacía al guardarse: si falla una, las anteriores ya están guardadas. Al terminar se avisa de los tiempos guardados y de los que son un nuevo mejor tiempo. Esta prueba no cambia el nivel del perfil. Tiene un enlace para ver el progreso.

**Perfil:** carga los datos del usuario y permite cambiar el nombre y el nivel (Principiante, Intermedio o Avanzado). Enlaza con el historial, crear plan, competiciones, prueba de nivel y notificaciones. La zona para borrar la cuenta está oculta, se abre al pulsar su enlace y pide la contraseña. Al cerrar sesión o borrar la cuenta se vuelve a `login.html`.

**Notificaciones:** hay 5 avisos: recordatorio de entrenamiento, plan nuevo, cambios del plan, competición próxima y récord personal. Se guardan al cambiar un interruptor o al pulsar el botón. Si el guardado falla, los interruptores vuelven a como estaban.

### Base de datos

Tiene 11 tablas:

- **Usuarios:** `usuarios` y `avisos`.
- **Ejercicios:** `ejercicios` y `estaciones_hyrox`.
- **Planes:** `planes`, `sesiones` (una por día, de 1 lunes a 7 domingo) y `sesion_ejercicios`.
- **Progreso:** `entrenamientos` (historial) y `marcas` (tiempos).
- **Competiciones:** `competiciones` y `checklist`.

Incluye 40 ejercicios, las 8 estaciones de Hyrox y un plan semanal de plantilla, que es el que no tiene usuario (`usuario_id` vacío). Sin esa plantilla no se pueden crear planes.

Al crear una cuenta se guardan juntos el usuario y sus avisos: si algo falla, no se guarda ninguno. Al borrar un usuario se borran también sus planes, entrenamientos, marcas, competiciones y avisos.

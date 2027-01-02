# RaceReady

Aplicación web para deportistas de CrossFit, Hyrox o DEKA que quieren mejorar sus entrenamientos y preparar competiciones. Está pensada primero para móvil.

## Estado actual

El proyecto está en desarrollo.

**Hecho:**

- Diseño de las pantallas, con datos de ejemplo en varias de ellas.
- Hoja de estilos común.
- Base de datos con datos iniciales.
- Servidor con la API de usuarios: registro, inicio y cierre de sesión, perfil, borrado de cuenta y avisos.
- Prueba automática del servidor con una base de datos simulada.

**Pendiente:**

- El JavaScript del navegador: las pantallas todavía no usan la API. Los formularios no guardan nada, el cronómetro no avanza y los datos que se ven son fijos.
- Las rutas de la API para planes, entrenamientos, marcas y competiciones.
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
| `sql/raceready.sql` | Crea la base de datos y añade los datos iniciales |
| `pruebas/prueba_servidor.js` | Prueba el servidor sin tocar la base de datos real |

### Páginas

| Archivo | Qué hace |
|---|---|
| `publico/index.html` | Portada. Al pulsarla lleva a iniciar sesión |
| `publico/login.html` | Formulario para iniciar sesión |
| `publico/registro.html` | Formulario para crear una cuenta |
| `publico/recuperar.html` | Aviso de que la función aún no está disponible |
| `publico/dashboard.html` | Inicio: competición activa, cuenta atrás, próximo entrenamiento y progreso |
| `publico/plan.html` | Plan semanal, con una tarjeta por día |
| `publico/crear-plan.html` | Formulario para crear un plan: nombre, objetivo y duración |
| `publico/entrenamiento.html` | Entrenamiento de un día: tipo, duración y ejercicios con series y peso |
| `publico/modificar-entrenamiento.html` | Formulario con ejercicio, series, cantidad, peso y día |
| `publico/en-entrenamiento.html` | Cronómetro y casillas para marcar los ejercicios hechos |
| `publico/progreso.html` | Gráfica de tiempos, con filtros por ejercicio y periodo |
| `publico/historial.html` | Lista de entrenamientos hechos y detalle de un WOD |
| `publico/competiciones.html` | Lista de competiciones, con la activa señalada |
| `publico/nueva-competicion.html` | Formulario para añadir una competición |
| `publico/checklist.html` | Lista de preparación de una competición: material, nutrición y estrategia |
| `publico/prueba-nivel.html` | Formulario para apuntar tiempos de 1.000 m en SkiErg, remo y carrera |
| `publico/perfil.html` | Nombre, nivel, enlaces a otras pantallas, cerrar sesión y borrar la cuenta |
| `publico/notificaciones.html` | Interruptores para elegir los avisos |
| `publico/css/estilos.css` | Colores, botones, formularios, menú y demás estilos |
| `publico/img/` | Carpeta para las imágenes, ahora vacía |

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

Para ver el diseño no hace falta instalar nada: abre `publico/index.html` o `publico/dashboard.html` en el navegador.

### Pasar la prueba

Después de `npm install`:

```bash
node pruebas/prueba_servidor.js
```

Cada caso muestra `BIEN` o `FALLO`. No necesita MySQL ni el archivo `.env`.

## Cómo funciona por dentro

### Servidor

Usa Node.js y Express. `servidor.js` muestra los archivos de `publico/` y envía a `rutas/usuarios.js` las peticiones que empiezan por `/api`. Las respuestas de la API son JSON.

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

### Páginas

Son HTML y CSS, sin librerías. Todas comparten `estilos.css`, que guarda los colores en variables y limita el ancho a 430px. Las pantallas principales tienen un menú fijo abajo con Inicio, Plan, Entreno, Progreso y Más.

**Acceso:** la portada lleva a `login.html`, y desde ahí se llega a `registro.html` y `recuperar.html`. Los formularios usan las comprobaciones del navegador. Todavía no se comprueba que las dos contraseñas del registro coincidan.

**Entrenamiento:** el recorrido es `dashboard.html` o `plan.html` → `entrenamiento.html` → `en-entrenamiento.html`. El día se indica con `?dia=`, de 1 (lunes) a 7 (domingo), pero por ahora se ve siempre el ejemplo del lunes. En `modificar-entrenamiento.html`, la lista de ejercicios aún está vacía.

**Progreso:** el recorrido es `progreso.html` → `historial.html`. La gráfica es un dibujo SVG fijo: si la línea baja, el tiempo mejora. Los filtros todavía no la cambian y la pestaña "Detalle del WOD" aún no se puede abrir.

**Competiciones:** el recorrido es `competiciones.html` → `checklist.html`. La competición se indica con `?id=`, pero por ahora se ve siempre el ejemplo de DEKA FIT. Las casillas se pueden marcar, pero no se guardan.

**Prueba de nivel:** cada prueba tiene minutos y segundos. Ningún campo es obligatorio, así que se puede rellenar solo una.

**Perfil:** enlaza con el historial, crear plan, competiciones, prueba de nivel y notificaciones. La zona para borrar la cuenta está oculta y se abre al pulsar su enlace.

### Base de datos

Tiene 11 tablas:

- **Usuarios:** `usuarios` y `avisos`.
- **Ejercicios:** `ejercicios` y `estaciones_hyrox`.
- **Planes:** `planes`, `sesiones` (una por día, de 1 lunes a 7 domingo) y `sesion_ejercicios`.
- **Progreso:** `entrenamientos` (historial) y `marcas` (tiempos).
- **Competiciones:** `competiciones` y `checklist`.

Incluye 40 ejercicios, las 8 estaciones de Hyrox y un plan semanal de plantilla, que es el que no tiene usuario (`usuario_id` vacío).

Al crear una cuenta se guardan juntos el usuario y sus avisos: si algo falla, no se guarda ninguno. Al borrar un usuario se borran también sus planes, entrenamientos, marcas, competiciones y avisos.

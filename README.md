# RaceReady

Aplicación web para deportistas de CrossFit, Hyrox o DEKA que quieren mejorar sus entrenamientos y preparar competiciones. Está pensada primero para móvil.

## Estado actual

El proyecto está en desarrollo.

**Hecho:**

- Portada y pantallas de iniciar sesión, crear cuenta y recuperar contraseña (solo el diseño).
- Hoja de estilos común.
- Base de datos con datos iniciales.

**Pendiente:**

- El servidor: `package.json` apunta a `servidor/servidor.js`, que todavía no existe.
- El JavaScript del navegador: los formularios aún no inician sesión ni crean cuentas.
- La recuperación de contraseña: la página avisa de que estará disponible más adelante.
- Las imágenes `logo.svg`, `fondo-inicio.jpg` y `fondo-login.jpg`, que se usan en las páginas pero no están en `publico/img/`.
- El resto de pantallas y la API descritas en `PROYECTO.md`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `PROYECTO.md` | Reglas del proyecto: tecnologías, diseño, páginas, API y seguridad |
| `package.json` | Dependencias y comando de arranque |
| `.env.example` | Archivo de ejemplo para la configuración |
| `.gitignore` | Archivos que Git no debe subir |
| `publico/index.html` | Portada. Al pulsarla lleva a iniciar sesión |
| `publico/login.html` | Formulario para iniciar sesión |
| `publico/registro.html` | Formulario para crear una cuenta |
| `publico/recuperar.html` | Aviso de que la función aún no está disponible |
| `publico/css/estilos.css` | Colores, botones, formularios, menú y demás estilos |
| `publico/img/` | Carpeta para las imágenes, ahora vacía |
| `sql/raceready.sql` | Crea la base de datos y añade los datos iniciales |

## Cómo se ejecuta

### Ver las pantallas

Abre `publico/index.html` en el navegador. No hace falta instalar nada.

### Crear la base de datos

Importa `sql/raceready.sql` una sola vez en phpMyAdmin o MySQL Workbench. Para empezar de cero, borra la base de datos `raceready` y vuelve a importarlo.

### Arrancar el servidor (cuando esté creado)

Necesita Node.js 20.6 o superior, MySQL y un archivo `.env` con la configuración.

```bash
npm install
npm start
```

Ahora mismo `npm start` falla porque falta `servidor/servidor.js`.

## Cómo funciona por dentro

### Páginas

Son HTML y CSS, sin librerías. Todas comparten `estilos.css`, que guarda los colores en variables y limita el ancho a 430px.

La portada lleva a `login.html`, y desde ahí se llega a `registro.html` y `recuperar.html`. Los formularios usan las comprobaciones del navegador: campos obligatorios, formato del email y, en el registro, contraseña de entre 8 y 72 caracteres. Todavía no se comprueba que las dos contraseñas del registro coincidan.

### Base de datos

Tiene 11 tablas:

- **Usuarios:** `usuarios` y `avisos`. De la contraseña solo se guarda su hash.
- **Ejercicios:** `ejercicios` y `estaciones_hyrox`.
- **Planes:** `planes`, `sesiones` (una por día, de 1 lunes a 7 domingo) y `sesion_ejercicios`.
- **Progreso:** `entrenamientos` (historial) y `marcas` (tiempos).
- **Competiciones:** `competiciones` y `checklist`.

Incluye 40 ejercicios, las 8 estaciones de Hyrox y un plan semanal de plantilla, que es el que no tiene usuario (`usuario_id` vacío).

Al borrar un usuario se borran también sus planes, entrenamientos, marcas, competiciones y avisos.

### Servidor previsto

Según `PROYECTO.md`, el navegador hablará con un servidor de Node.js y Express mediante una API en JSON, y el servidor consultará MySQL. Las dependencias ya están en `package.json`:

- `express`: servidor web.
- `mysql2`: conexión con MySQL.
- `express-session`: sesiones de usuario.
- `bcryptjs`: hash de las contraseñas.
- `express-rate-limit`: límite de intentos de acceso.

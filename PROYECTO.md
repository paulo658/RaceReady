# RaceReady: reglas del proyecto

Web para móvil que ayuda a preparar competiciones de CrossFit, Hyrox y DEKA.
Este archivo manda: léelo entero antes de escribir código y no cambies nombres de archivos, rutas ni tablas.

## Tecnologías

- HTML, CSS y JavaScript en el navegador, sin librerías ni frameworks.
- JavaScript con Node.js y Express en el servidor, porque el navegador no puede hablar directamente con MySQL.
- MySQL. Las tablas están en `sql/raceready.sql`. Léelo antes de escribir una consulta y no lo modifiques.
- Paquetes permitidos: express, mysql2, express-session, bcryptjs y express-rate-limit. Ninguno más.

## Carpetas

- `publico/`: todo lo que ve el navegador. HTML aquí, `publico/css/estilos.css`, `publico/js/` y `publico/img/`.
- `servidor/`: `servidor.js` (arranque), `conexion.js` (MySQL), `sesion.js` (comprueba el login) y `rutas/` (un archivo por tema).
- `sql/`: la base de datos.

## Estilo del código

- Nombres y comentarios en español, código sencillo para un estudiante de 2º de DAW.
- Orden dentro de cada archivo JavaScript: variables, clases, objetos, funciones y main. Si un apartado no hace falta, se omite.
- En el servidor, `require` y `module.exports`. En el navegador, un `<script src="js/..." defer>` por página, sin JavaScript dentro del HTML.
- `async/await` con `try/catch`. Funciones cortas.

## Diseño

- Móvil primero, contenido centrado con ancho máximo de 430px. Letra Inter o sans-serif.
- Variables CSS: `--fondo #1e1e1e`, `--tarjeta #2a2a2a`, `--naranja #ff5a1f` (títulos y botones de acceso), `--azul #1b3a5c` (botones de acción), `--turquesa #2ec4b6` (flechas, enlaces, subtítulos y sección actual), `--texto #ffffff`, `--texto-suave #b5b5b5`, `--error #ff8a80`.
- El azul solo se usa de fondo con texto blanco. Nunca como color de texto, porque no se lee.
- Clases comunes, siempre estas: `pantalla`, `cabecera`, `volver`, `tarjeta`, `campo`, `boton-naranja`, `boton-azul`, `enlace`, `subtitulo`, `pestanas`, `menu-inferior`, `actual`, `mensaje`, `mensaje-error`, `oculto`.
- `cabecera` es una flecha turquesa para volver y el título en naranja.
- `menu-inferior` va fijo abajo, con icono SVG y texto: Inicio `dashboard.html`, Plan `plan.html`, Entreno `entrenamiento.html`, Progreso `progreso.html` y Más `perfil.html`. La sección actual lleva la clase `actual`.
- Cada campo tiene su `label`. Los botones miden al menos 44px de alto.

## Páginas y flecha de volver

| Página | Contenido | Vuelve a | Menú |
|---|---|---|---|
| index.html | Portada, enlaza a login | - | no |
| login.html | Iniciar sesión | - | no |
| registro.html | Crear cuenta | login.html | no |
| recuperar.html | Recuperar contraseña | login.html | no |
| dashboard.html | Resumen | - | sí |
| plan.html | Plan semanal | dashboard.html | sí |
| entrenamiento.html | Entrenamiento de un día (`?dia=1`) | plan.html | sí |
| en-entrenamiento.html | Cronómetro (`?dia=1`) | entrenamiento.html | sí |
| modificar-entrenamiento.html | Cambiar un ejercicio (`?dia=1&id=5`) | plan.html | no |
| crear-plan.html | Crear plan | plan.html | no |
| progreso.html | Gráfica de tiempos | dashboard.html | sí |
| historial.html | Entrenamientos hechos | progreso.html | sí |
| prueba-nivel.html | Guardar tiempos | perfil.html | sí |
| competiciones.html | Mis competiciones | dashboard.html | sí |
| nueva-competicion.html | Añadir competición | competiciones.html | no |
| checklist.html | Checklist (`?id=3`) | competiciones.html | sí |
| perfil.html | Perfil | dashboard.html | no |
| notificaciones.html | Avisos | perfil.html | no |

## API

Todo es JSON. Los errores son `{"error": "texto para el usuario"}`. Con ✱, hace falta haber iniciado sesión; si no, 401.

| Ruta | Recibe | Devuelve |
|---|---|---|
| POST /api/registro | nombre, email, clave | 201 y el usuario, ya con la sesión iniciada. 409 si el email existe |
| POST /api/login | email, clave | el usuario. 401 si no coincide |
| POST /api/logout ✱ | - | `{"ok": true}` |
| GET /api/yo ✱ | - | `{id, nombre, email, nivel}` |
| PUT /api/yo ✱ | nombre, nivel | el usuario |
| DELETE /api/yo ✱ | clave | borra la cuenta y todos sus datos |
| GET /api/ejercicios ✱ | `?categoria=` opcional | lista de ejercicios |
| GET /api/plan ✱ | - | plan activo con `sesiones` (los 7 días y, en cada uno, `ejercicios`), o `null` |
| POST /api/planes ✱ | nombre, objetivo, semanas | 201 y el plan, copiado de la plantilla. Queda como único activo |
| PUT /api/sesion-ejercicios/:id ✱ | ejercicio_id, series, cantidad, peso_kg, dia | `{"ok": true}` |
| POST /api/entrenamientos ✱ | sesion_id, segundos | 201 |
| GET /api/entrenamientos ✱ | - | historial, del más nuevo al más antiguo |
| GET /api/competiciones ✱ | - | lista ordenada por fecha |
| POST /api/competiciones ✱ | tipo, nombre, fecha, categoria, objetivo | 201. Crea también su checklist. La primera queda activa |
| PUT /api/competiciones/:id/activa ✱ | - | deja activa solo esa |
| GET /api/competiciones/:id/checklist ✱ | - | `{competicion, elementos}` |
| PUT /api/checklist/:id ✱ | hecho | `{"ok": true}` |
| GET /api/marcas ✱ | `?ejercicio_id=&meses=` opcionales | tiempos, del más antiguo al más nuevo |
| POST /api/marcas ✱ | ejercicio_id, metros, segundos | 201 y `mejora` (true si supera su mejor tiempo en esa distancia) |
| GET y PUT /api/avisos ✱ | los 5 avisos | los 5 avisos |
| GET /api/resumen ✱ | - | `{nombre, nivel, competicion, dias_restantes, proximo, porcentaje}` |

Cómo se calcula el resumen:

- `competicion`: la activa, o `null`. `dias_restantes`: días hasta su fecha.
- `proximo`: la primera sesión que no sea Descanso desde hoy, o `null` si no hay plan.
- `porcentaje`: entrenamientos hechos esta semana (de lunes a domingo, contando cada día una vez) dividido entre las sesiones del plan que no son Descanso, por 100, con máximo 100.

## Datos

- `dia`: 1 es lunes y 7 es domingo. En JavaScript, `getDay()` da 0 el domingo, así que hay que convertirlo.
- La plantilla es el plan con `usuario_id IS NULL`. Al crear un plan se copian sus sesiones y ejercicios en una transacción.
- MySQL devuelve los BOOLEAN como 0 o 1.
- La unidad de `cantidad` está en `ejercicios.medida`.
- Las fechas se guardan como `AAAA-MM-DD` y se enseñan como "18 abr 2027". En la conexión se usa `dateStrings: true`.
- Un usuario nuevo no tiene nada: cada pantalla necesita un mensaje para cuando está vacía y un botón para empezar.

## Seguridad, obligatorio

1. Consultas siempre con `?` y `execute`. Nunca juntar texto del usuario con SQL.
2. Toda consulta de datos personales comprueba `usuario_id` con el de la sesión, nunca con uno que mande el navegador. Si el dato es de otro usuario, 404.
3. Contraseñas con bcryptjs, coste 12, entre 8 y 72 caracteres. `clave_hash` no sale nunca en una respuesta ni en la consola.
4. Al iniciar sesión se regenera la sesión. Cookie `httpOnly` y `sameSite: 'strict'`.
5. Si el login falla, el mensaje es siempre el mismo: "Email o contraseña incorrectos". Máximo 10 intentos cada 15 minutos.
6. El servidor valida todo otra vez, aunque ya lo haga el formulario.
7. En el navegador, los datos se ponen con `textContent` o `value`. Nunca con `innerHTML`.
8. Express solo publica la carpeta `publico`.
9. Las claves van en `.env`, que no se sube a Git. Los errores internos se escriben en la consola del servidor y al usuario le llega "Ha ocurrido un error".
10. Solo se piden los datos necesarios. No se guardan datos de salud.

## Para los agentes

- No ejecutes `servidor/servidor.js` ni nada de `publico/js/`: usa comprobar_sintaxis.
- Que falten `node_modules`, `.env`, la base de datos, `document` o `window` no es un fallo del código.
- No toques archivos que la orden no pida.

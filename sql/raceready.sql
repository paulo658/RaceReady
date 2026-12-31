-- Base de datos de RaceReady
-- Se importa UNA vez en phpMyAdmin o MySQL Workbench.
-- Para empezar de cero: borra la base de datos raceready y vuelve a importar.

CREATE DATABASE IF NOT EXISTS raceready CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE raceready;
SET NAMES utf8mb4;

-- ---------- TABLAS ----------

CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  clave_hash VARCHAR(255) NOT NULL,            -- nunca la contraseña, solo su hash
  nivel ENUM('Principiante','Intermedio','Avanzado') NOT NULL DEFAULT 'Principiante',
  fecha_alta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE ejercicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  disciplina ENUM('CrossFit','Hyrox','Ambas') NOT NULL,
  categoria ENUM('Fuerza','Halterofilia','Gimnástico','Cardio','Metcon','Core','Movilidad') NOT NULL,
  nivel ENUM('Principiante','Intermedio','Avanzado') NOT NULL,
  medida ENUM('repeticiones','metros','calorias','segundos') NOT NULL,
  material VARCHAR(80) NOT NULL,
  descripcion VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- Las 8 estaciones de Hyrox, en orden
CREATE TABLE estaciones_hyrox (
  orden TINYINT PRIMARY KEY,
  ejercicio_id INT NOT NULL,
  cantidad VARCHAR(30) NOT NULL,
  FOREIGN KEY (ejercicio_id) REFERENCES ejercicios(id)
) ENGINE=InnoDB;

CREATE TABLE competiciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  tipo ENUM('Hyrox','CrossFit','DEKA') NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  fecha DATE NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  objetivo VARCHAR(100) NOT NULL,
  activa BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE checklist (
  id INT AUTO_INCREMENT PRIMARY KEY,
  competicion_id INT NOT NULL,
  grupo ENUM('Material','Nutrición','Estrategia') NOT NULL,
  texto VARCHAR(80) NOT NULL,
  hecho BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (competicion_id) REFERENCES competiciones(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- El plan con usuario_id NULL es la plantilla: se copia cuando un usuario crea su plan
CREATE TABLE planes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NULL,
  nombre VARCHAR(100) NOT NULL,
  objetivo VARCHAR(100) NOT NULL,
  semanas TINYINT NOT NULL DEFAULT 4,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_inicio DATE NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Una sesión por día de la semana: 1 = lunes, 7 = domingo
CREATE TABLE sesiones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plan_id INT NOT NULL,
  dia TINYINT NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  minutos SMALLINT NOT NULL,
  UNIQUE (plan_id, dia),
  FOREIGN KEY (plan_id) REFERENCES planes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE sesion_ejercicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesion_id INT NOT NULL,
  ejercicio_id INT NOT NULL,
  orden TINYINT NOT NULL,
  series TINYINT NOT NULL,
  cantidad VARCHAR(20) NOT NULL,               -- '6-8', '500'... la unidad está en ejercicios.medida
  peso_kg DECIMAL(5,1) NULL,
  nota VARCHAR(100) NULL,
  FOREIGN KEY (sesion_id) REFERENCES sesiones(id) ON DELETE CASCADE,
  FOREIGN KEY (ejercicio_id) REFERENCES ejercicios(id)
) ENGINE=InnoDB;

-- Historial. Guarda el tipo para no perderlo si se borra el plan
CREATE TABLE entrenamientos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  sesion_id INT NULL,
  tipo VARCHAR(50) NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  segundos INT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (sesion_id) REFERENCES sesiones(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Tiempos de la prueba de nivel. De aquí sale la gráfica de Progreso
CREATE TABLE marcas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  ejercicio_id INT NOT NULL,
  metros INT NOT NULL,
  segundos INT NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (ejercicio_id) REFERENCES ejercicios(id)
) ENGINE=InnoDB;

CREATE TABLE avisos (
  usuario_id INT PRIMARY KEY,
  recordatorio BOOLEAN NOT NULL DEFAULT TRUE,
  plan_nuevo BOOLEAN NOT NULL DEFAULT TRUE,
  cambios_plan BOOLEAN NOT NULL DEFAULT TRUE,
  competicion BOOLEAN NOT NULL DEFAULT TRUE,
  record_personal BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- 40 EJERCICIOS ----------

INSERT INTO ejercicios (nombre, disciplina, categoria, nivel, medida, material, descripcion) VALUES
('Sentadilla trasera','CrossFit','Fuerza','Principiante','repeticiones','Barra','Con la barra en la espalda, baja la cadera por debajo de la rodilla y sube.'),
('Sentadilla frontal','CrossFit','Fuerza','Intermedio','repeticiones','Barra','Con la barra apoyada delante, sobre los hombros, baja con el pecho alto y sube.'),
('Sentadilla overhead','CrossFit','Fuerza','Avanzado','repeticiones','Barra','Sentadilla con la barra por encima de la cabeza y los brazos estirados.'),
('Peso muerto','CrossFit','Fuerza','Principiante','repeticiones','Barra','Levanta la barra del suelo hasta la cadera con la espalda recta.'),
('Press banca','CrossFit','Fuerza','Principiante','repeticiones','Barra y banco','Tumbado en el banco, baja la barra al pecho y empújala hasta estirar los brazos.'),
('Press militar','CrossFit','Fuerza','Principiante','repeticiones','Barra','De pie, empuja la barra desde los hombros hasta encima de la cabeza sin usar las piernas.'),
('Push press','CrossFit','Fuerza','Intermedio','repeticiones','Barra','Como el press militar, pero con un pequeño impulso de piernas.'),
('Remo con barra','CrossFit','Fuerza','Principiante','repeticiones','Barra','Inclinado y con la espalda recta, lleva la barra hacia el abdomen.'),
('Cargada','CrossFit','Halterofilia','Intermedio','repeticiones','Barra','Lleva la barra del suelo a los hombros en un solo movimiento.'),
('Arrancada','CrossFit','Halterofilia','Avanzado','repeticiones','Barra','Lleva la barra del suelo a encima de la cabeza en un solo movimiento.'),
('Clean and jerk','CrossFit','Halterofilia','Avanzado','repeticiones','Barra','Cargada hasta los hombros y después empuje por encima de la cabeza.'),
('Thruster','CrossFit','Halterofilia','Intermedio','repeticiones','Barra','Sentadilla frontal seguida de un empuje por encima de la cabeza sin parar.'),
('Dominadas','CrossFit','Gimnástico','Intermedio','repeticiones','Barra de dominadas','Colgado de la barra, sube hasta pasar la barbilla por encima.'),
('Pecho a barra','CrossFit','Gimnástico','Avanzado','repeticiones','Barra de dominadas','Dominada en la que el pecho toca la barra.'),
('Toes to bar','CrossFit','Gimnástico','Intermedio','repeticiones','Barra de dominadas','Colgado de la barra, sube los pies hasta tocarla.'),
('Muscle-up','CrossFit','Gimnástico','Avanzado','repeticiones','Anillas o barra','Dominada que termina con un fondo por encima de la barra o las anillas.'),
('Flexiones','CrossFit','Gimnástico','Principiante','repeticiones','Ninguno','Con el cuerpo recto, baja el pecho al suelo y empuja.'),
('Flexiones haciendo el pino','CrossFit','Gimnástico','Avanzado','repeticiones','Pared','Haciendo el pino contra la pared, baja la cabeza al suelo y empuja.'),
('Fondos en anillas','CrossFit','Gimnástico','Avanzado','repeticiones','Anillas','Apoyado en las anillas, baja flexionando los codos y sube.'),
('Pistol squat','CrossFit','Gimnástico','Avanzado','repeticiones','Ninguno','Sentadilla con una sola pierna y la otra estirada delante.'),
('Carrera','Ambas','Cardio','Principiante','metros','Ninguno','Correr a un ritmo constante o por series. En Hyrox hay 1 km antes de cada estación.'),
('Remo','Ambas','Cardio','Principiante','metros','Remo ergómetro','Empuja con las piernas, inclina la espalda y termina tirando con los brazos.'),
('SkiErg','Ambas','Cardio','Principiante','metros','SkiErg','Tira de las dos asas hacia abajo usando brazos, abdomen y cadera.'),
('Air bike','CrossFit','Cardio','Principiante','calorias','Bicicleta de aire','Pedalea y empuja con los brazos a la vez.'),
('Double unders','CrossFit','Cardio','Intermedio','repeticiones','Comba','La cuerda pasa dos veces por debajo de los pies en cada salto.'),
('Burpees','CrossFit','Metcon','Principiante','repeticiones','Ninguno','Baja con el pecho al suelo, levántate y salta.'),
('Burpees con salto de longitud','Hyrox','Metcon','Intermedio','metros','Ninguno','Un burpee seguido de un salto largo hacia delante, avanzando la distancia marcada.'),
('Wall balls','Ambas','Metcon','Principiante','repeticiones','Balón medicinal','Sentadilla con el balón y lanzamiento a una marca en la pared.'),
('Kettlebell swings','CrossFit','Metcon','Principiante','repeticiones','Kettlebell','Balancea la pesa rusa con el impulso de la cadera.'),
('Saltos al cajón','CrossFit','Metcon','Principiante','repeticiones','Cajón','Salta con los dos pies encima del cajón y estira la cadera.'),
('Zancadas con saco','Hyrox','Metcon','Intermedio','metros','Saco de arena','Avanza dando zancadas con el saco sobre los hombros.'),
('Zancadas caminando','CrossFit','Metcon','Principiante','metros','Ninguno','Avanza dando pasos largos hasta tocar el suelo con la rodilla.'),
('Paseo del granjero','Ambas','Metcon','Principiante','metros','Dos kettlebells','Camina con un peso en cada mano, con la espalda recta.'),
('Empuje de trineo','Hyrox','Metcon','Intermedio','metros','Trineo','Empuja el trineo con los brazos firmes y pasos cortos.'),
('Arrastre de trineo','Hyrox','Metcon','Intermedio','metros','Trineo y cuerda','Tira de la cuerda para acercar el trineo hacia ti.'),
('Sit-ups','CrossFit','Core','Principiante','repeticiones','Ninguno','Tumbado boca arriba, sube el tronco hasta quedar sentado.'),
('Plancha','CrossFit','Core','Principiante','segundos','Ninguno','Aguanta sobre los antebrazos con el cuerpo recto.'),
('Hollow hold','CrossFit','Core','Intermedio','segundos','Ninguno','Boca arriba, aguanta con los brazos y las piernas levantados del suelo.'),
('Movilidad de cadera','Ambas','Movilidad','Principiante','segundos','Ninguno','Zancada baja mantenida para ganar movilidad en la cadera.'),
('Movilidad de hombros','Ambas','Movilidad','Principiante','segundos','Goma o pica','Lleva la goma o la pica por encima de la cabeza y hacia atrás sin forzar.');

INSERT INTO estaciones_hyrox (orden, ejercicio_id, cantidad) VALUES
(1,(SELECT id FROM ejercicios WHERE nombre='SkiErg'),'1000 m'),
(2,(SELECT id FROM ejercicios WHERE nombre='Empuje de trineo'),'50 m'),
(3,(SELECT id FROM ejercicios WHERE nombre='Arrastre de trineo'),'50 m'),
(4,(SELECT id FROM ejercicios WHERE nombre='Burpees con salto de longitud'),'80 m'),
(5,(SELECT id FROM ejercicios WHERE nombre='Remo'),'1000 m'),
(6,(SELECT id FROM ejercicios WHERE nombre='Paseo del granjero'),'200 m'),
(7,(SELECT id FROM ejercicios WHERE nombre='Zancadas con saco'),'100 m'),
(8,(SELECT id FROM ejercicios WHERE nombre='Wall balls'),'100 repeticiones');

-- ---------- PLAN PLANTILLA (la semana del diseño) ----------

INSERT INTO planes (usuario_id, nombre, objetivo, semanas, activo, fecha_inicio)
VALUES (NULL, 'Plantilla', 'Preparar una competición', 4, FALSE, '2027-01-01');
SET @plan = LAST_INSERT_ID();

INSERT INTO sesiones (plan_id, dia, tipo, minutos) VALUES
(@plan,1,'Fuerza + Metcon',60),(@plan,2,'Movilidad + Cardio',45),(@plan,3,'Fuerza',60),
(@plan,4,'Metcon',45),(@plan,5,'Descanso',0),(@plan,6,'Cardio',50),(@plan,7,'Movilidad',30);

INSERT INTO sesion_ejercicios (sesion_id, ejercicio_id, orden, series, cantidad, nota)
SELECT s.id, e.id, t.orden, t.series, t.cantidad, t.nota
FROM (
  SELECT 1 AS dia, 1 AS orden, 'Sentadilla trasera' AS ejercicio, 4 AS series, '6-8' AS cantidad, NULL AS nota
  UNION ALL SELECT 1,2,'Press banca',4,'8-10',NULL
  UNION ALL SELECT 1,3,'Dominadas',4,'8-10',NULL
  UNION ALL SELECT 1,4,'Burpees',1,'10','AMRAP 12 min junto con los swings'
  UNION ALL SELECT 1,5,'Kettlebell swings',1,'15','AMRAP 12 min junto con los burpees'
  UNION ALL SELECT 2,1,'Movilidad de cadera',3,'60','Cada lado'
  UNION ALL SELECT 2,2,'Movilidad de hombros',3,'60',NULL
  UNION ALL SELECT 2,3,'Remo',5,'500','Descansa 90 segundos'
  UNION ALL SELECT 3,1,'Peso muerto',4,'5',NULL
  UNION ALL SELECT 3,2,'Press militar',4,'8',NULL
  UNION ALL SELECT 3,3,'Remo con barra',4,'8',NULL
  UNION ALL SELECT 3,4,'Plancha',3,'45',NULL
  UNION ALL SELECT 4,1,'Wall balls',5,'20',NULL
  UNION ALL SELECT 4,2,'Zancadas con saco',4,'25',NULL
  UNION ALL SELECT 4,3,'Paseo del granjero',4,'50',NULL
  UNION ALL SELECT 4,4,'Burpees con salto de longitud',4,'20',NULL
  UNION ALL SELECT 6,1,'Carrera',4,'1000','Descansa 2 minutos'
  UNION ALL SELECT 6,2,'SkiErg',4,'500','Descansa 90 segundos'
  UNION ALL SELECT 7,1,'Movilidad de cadera',4,'60','Cada lado'
  UNION ALL SELECT 7,2,'Movilidad de hombros',4,'60',NULL
) AS t
JOIN sesiones s ON s.plan_id = @plan AND s.dia = t.dia
JOIN ejercicios e ON e.nombre = t.ejercicio;

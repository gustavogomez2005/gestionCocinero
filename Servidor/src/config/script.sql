CREATE DATABASE IF NOT EXISTS arte_culinario CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE arte_culinario;

-- 1. Tabla de Usuarios (Login flexible, bloqueo por 3 intentos, OAuth y recuperación)
CREATE TABLE usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE,
    email VARCHAR(120) UNIQUE,
    telefono VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NULL,
    oauth_provider ENUM('local', 'google', 'github', 'instagram', 'twitter', 'facebook', 'linkedin') DEFAULT 'local',
    oauth_id VARCHAR(150) NULL,
    intentos_fallidos TINYINT UNSIGNED DEFAULT 0,
    bloqueado BOOLEAN DEFAULT FALSE,
    reset_token VARCHAR(255) NULL,
    reset_token_expira DATETIME NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_usuario_alfabetico CHECK (
        username IS NULL OR username REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9._-]+$'
    ),
    CONSTRAINT chk_telefono_numerico CHECK (
        telefono IS NULL OR telefono REGEXP '^[0-9]{7,15}$'
    )
);

-- Lista negra de JWT para cierre de sesión seguro
CREATE TABLE tokens_revocados (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(512) NOT NULL,
    expira_en DATETIME NOT NULL
);

-- 2. Fuentes Documentales y Ubicación Física
CREATE TABLE fuentes_documentales (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    titulo_fuente VARCHAR(150) NOT NULL,
    tipo_fuente ENUM('Libro', 'Prensa', 'TV', 'Familia', 'Otro') NOT NULL,
    ubicacion_fisica VARCHAR(200) NOT NULL,
    observaciones VARCHAR(255) NULL,
    CONSTRAINT chk_fuente_titulo CHECK (
        titulo_fuente REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    ),
    CONSTRAINT chk_fuente_ubicacion CHECK (
        ubicacion_fisica REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    )
);

-- 3. Catálogos Normalizados (Tipos de plato, Ingredientes y Utensilios)
CREATE TABLE tipos_plato (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    CONSTRAINT chk_tipo_plato_letras CHECK (
        nombre REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    )
);

CREATE TABLE ingredientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    CONSTRAINT chk_ingrediente_letras CHECK (
        nombre REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    )
);

CREATE TABLE utensilios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    CONSTRAINT chk_utensilio_letras CHECK (
        nombre REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    )
);

-- 4. Recetas (Identificadas por numero_clave; permite repetir nombre_plato)
CREATE TABLE recetas (
    numero_clave INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_plato VARCHAR(120) NOT NULL,
    tipo_plato_id INT UNSIGNED NOT NULL,
    ingrediente_principal_id INT UNSIGNED NOT NULL,
    fuente_id INT UNSIGNED NOT NULL,
    tiempo_total_min INT UNSIGNED NOT NULL,
    precio DECIMAL(10, 2) UNSIGNED NOT NULL,
    comentario_personal TEXT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tipo_plato_id) REFERENCES tipos_plato(id) ON DELETE RESTRICT,
    FOREIGN KEY (ingrediente_principal_id) REFERENCES ingredientes(id) ON DELETE RESTRICT,
    FOREIGN KEY (fuente_id) REFERENCES fuentes_documentales(id) ON DELETE RESTRICT,
    CONSTRAINT chk_nombre_plato_letras CHECK (
        nombre_plato REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    ),
    CONSTRAINT chk_tiempo_total_num CHECK (tiempo_total_min > 0),
    CONSTRAINT chk_precio_num CHECK (precio >= 0)
);

-- 5. Pasos de Elaboración de cada Receta
CREATE TABLE pasos_receta (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    receta_clave INT UNSIGNED NOT NULL,
    numero_paso INT UNSIGNED NOT NULL,
    operacion VARCHAR(150) NOT NULL,
    tiempo_previsto_min INT UNSIGNED NOT NULL,
    comentario_opcional VARCHAR(255) NULL,
    UNIQUE KEY uk_receta_paso (receta_clave, numero_paso),
    FOREIGN KEY (receta_clave) REFERENCES recetas(numero_clave) ON DELETE CASCADE,
    CONSTRAINT chk_operacion_letras CHECK (
        operacion REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    ),
    CONSTRAINT chk_tiempo_paso_num CHECK (tiempo_previsto_min > 0)
);

-- 6. Ingredientes necesarios por Paso (N:M)
CREATE TABLE paso_ingredientes (
    paso_id INT UNSIGNED NOT NULL,
    ingrediente_id INT UNSIGNED NOT NULL,
    cantidad DECIMAL(8, 2) UNSIGNED NOT NULL,
    unidad_medida VARCHAR(30) NOT NULL,
    PRIMARY KEY (paso_id, ingrediente_id),
    FOREIGN KEY (paso_id) REFERENCES pasos_receta(id) ON DELETE CASCADE,
    FOREIGN KEY (ingrediente_id) REFERENCES ingredientes(id) ON DELETE RESTRICT,
    CONSTRAINT chk_cantidad_num CHECK (cantidad > 0),
    CONSTRAINT chk_unidad_letras CHECK (
        unidad_medida REGEXP '^[A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+( [A-Za-zÁÉÍÓÚáéíóúÑñÜü.]+)*$'
    )
);

-- 7. Utensilios especiales por Paso (N:M - si no requiere, no se insertan filas)
CREATE TABLE paso_utensilios (
    paso_id INT UNSIGNED NOT NULL,
    utensilio_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (paso_id, utensilios_id),
    FOREIGN KEY (paso_id) REFERENCES pasos_receta(id) ON DELETE CASCADE,
    FOREIGN KEY (utensilio_id) REFERENCES utensilios(id) ON DELETE RESTRICT
);

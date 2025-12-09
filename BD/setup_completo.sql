-- ============================================
-- SCRIPT COMPLETO DE BASE DE DATOS
-- Sistema de Trazabilidad Lavandería
-- ============================================
-- Este script elimina y recrea la base de datos completa
-- Incluye: tablas, índices, datos de ejemplo y usuarios
-- 
-- USO:
--   mysql -u root -p < BD/setup_completo.sql
-- ============================================

-- ============================================
-- PASO 1: Eliminar base de datos existente (si existe)
-- ============================================
DROP DATABASE IF EXISTS sistema_trazabilidad_lavanderia;

-- ============================================
-- PASO 2: Crear base de datos nueva
-- ============================================
CREATE DATABASE sistema_trazabilidad_lavanderia
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE sistema_trazabilidad_lavanderia;

-- ============================================
-- TABLA 1: hoteles (clientes)
-- ============================================
CREATE TABLE hoteles (
    hotel_id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    codigo_hotel VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    direccion TEXT,
    telefono VARCHAR(20),
    email VARCHAR(100),
    categoria ENUM('5_estrellas', '4_estrellas', '3_estrellas', 'boutique', 'hostal') DEFAULT '3_estrellas',
    contrato_activo BOOLEAN DEFAULT TRUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_codigo (codigo_hotel),
    INDEX idx_categoria (categoria),
    INDEX idx_activo (contrato_activo)
);

-- ============================================
-- TABLA 2: guias_maestras (cabecera guías)
-- ============================================
CREATE TABLE guias_maestras (
    guia_id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    hotel_id VARCHAR(36) NOT NULL,
    numero_guia VARCHAR(50) UNIQUE NOT NULL,
    fecha_recepcion DATETIME NOT NULL,
    fecha_entrega_prometida DATETIME NOT NULL,
    fecha_entrega_real DATETIME,
    
    -- Estados de trazabilidad (workflow completo)
    estado_actual ENUM(
        'recepcion',
        'clasificacion',
        'lavado',
        'secado',
        'planchado',
        'control_calidad',
        'empaquetado',
        'despacho',
        'entrega',
        'incidencia'
    ) DEFAULT 'recepcion',
    
    tipo_servicio ENUM('normal', 'express', 'urgente') DEFAULT 'normal',
    total_prendas INT DEFAULT 0,
    prendas_a_despachar INT DEFAULT NULL COMMENT 'Cantidad de prendas a despachar (registrada en estado empaquetado)',
    peso_total_kg DECIMAL(8,2),
    
    -- Campos para análisis
    complejidad_estimada ENUM('baja', 'media', 'alta') DEFAULT 'media',
    prioridad_cliente ENUM('alta', 'media', 'baja') DEFAULT 'media',
    
    observaciones TEXT,
    usuario_registro VARCHAR(100),
    
    -- Auditoría
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (hotel_id) REFERENCES hoteles(hotel_id) ON DELETE RESTRICT,
    
    INDEX idx_numero_guia (numero_guia),
    INDEX idx_fecha_recepcion (fecha_recepcion),
    INDEX idx_estado (estado_actual),
    INDEX idx_hotel_fecha (hotel_id, fecha_recepcion),
    INDEX idx_prendas_despachar (prendas_a_despachar)
);

-- ============================================
-- TABLA 3: guia_detalles (prendas por guía)
-- ============================================
CREATE TABLE guia_detalles (
    detalle_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    guia_id VARCHAR(36) NOT NULL,
    
    -- Clasificación de prendas
    tipo_prenda ENUM(
        'sabana_sencilla',
        'sabana_doble',
        'funda_almohada',
        'toalla_banio',
        'toalla_mano',
        'toalla_rostro',
        'cubrecama',
        'colcha',
        'cortina',
        'uniforme_cocina',
        'uniforme_recepcion',
        'mantel',
        'servilleta'
    ) NOT NULL,
    
    cantidad INT NOT NULL DEFAULT 1,
    estado_prenda ENUM('optimo', 'manchado', 'danado', 'perdido') DEFAULT 'optimo',
    
    -- Para análisis de clustering
    tiempo_procesamiento_min INT, -- Tiempo estimado en minutos
    complejidad_prenda ENUM('baja', 'media', 'alta') DEFAULT 'media',
    
    FOREIGN KEY (guia_id) REFERENCES guias_maestras(guia_id) ON DELETE CASCADE,
    
    INDEX idx_guia (guia_id),
    INDEX idx_tipo_prenda (tipo_prenda),
    INDEX idx_complejidad (complejidad_prenda)
);

-- ============================================
-- TABLA 4: eventos_trazabilidad (log de estados)
-- ============================================
CREATE TABLE eventos_trazabilidad (
    evento_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    guia_id VARCHAR(36) NOT NULL,
    estado_anterior VARCHAR(50),
    estado_nuevo VARCHAR(50) NOT NULL,
    usuario VARCHAR(100),
    observacion TEXT,
    fecha_evento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (guia_id) REFERENCES guias_maestras(guia_id) ON DELETE CASCADE,
    
    INDEX idx_guia_fecha (guia_id, fecha_evento),
    INDEX idx_estado_nuevo (estado_nuevo)
);

-- ============================================
-- TABLA 5: clusters_resultados (para K-means)
-- ============================================
CREATE TABLE clusters_resultados (
    cluster_id INT PRIMARY KEY,
    nombre_cluster VARCHAR(100) NOT NULL,
    descripcion TEXT,
    caracteristicas JSON, -- { "tiempo_promedio": 120, "complejidad": "alta" }
    centroides JSON, -- Valores de centroide del cluster
    fecha_calculo TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total_guias INT DEFAULT 0
);

-- ============================================
-- TABLA 6: guias_clusters (asignación)
-- ============================================
CREATE TABLE guias_clusters (
    asignacion_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    guia_id VARCHAR(36) NOT NULL,
    cluster_id INT NOT NULL,
    distancia_centroide DECIMAL(10,4),
    fecha_asignacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (guia_id) REFERENCES guias_maestras(guia_id) ON DELETE CASCADE,
    FOREIGN KEY (cluster_id) REFERENCES clusters_resultados(cluster_id),
    
    UNIQUE KEY uk_guia_cluster (guia_id, cluster_id),
    INDEX idx_cluster (cluster_id)
);

-- ============================================
-- TABLA 7: usuarios (autenticación JWT)
-- ============================================
CREATE TABLE usuarios (
    usuario_id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(150),
    rol ENUM('admin', 'operario', 'supervisor') DEFAULT 'operario',
    activo BOOLEAN DEFAULT TRUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_rol (rol)
);

-- drop database sistema_trazabilidad_lavanderia;

commit;
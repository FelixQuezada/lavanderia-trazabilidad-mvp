USE sistema_trazabilidad_lavanderia;

-- HOTELES DE PRUEBA
INSERT INTO hoteles (hotel_id, codigo_hotel, nombre, direccion, telefono, email, categoria, contrato_activo)
VALUES
('HOTEL-001', 'H001', 'Hotel Pacífico 5*', 'Av. Costa 123', '999111222', 'contacto@pacifico5.com', '5_estrellas', TRUE),
('HOTEL-002', 'H002', 'Hotel Centro 4*', 'Jr. Centro 456', '999222333', 'recepcion@centro4.com', '4_estrellas', TRUE),
('HOTEL-003', 'H003', 'Hostal Económico 3*', 'Psje. Ahorro 789', '999333444', 'info@hostalecono.com', '3_estrellas', TRUE);

commit;

-- GUIAS MAESTRAS DE PRUEBA
INSERT INTO guias_maestras (
    guia_id,
    hotel_id,
    numero_guia,
    fecha_recepcion,
    fecha_entrega_prometida,
    fecha_entrega_real,
    estado_actual,
    tipo_servicio,
    total_prendas,
    peso_total_kg,
    complejidad_estimada,
    prioridad_cliente,
    observaciones,
    usuario_registro
) VALUES
-- =========================
-- HISTÓRICAS (tiempos muy largos)
-- =========================
('1a07d558-d250-11f0-a769-4581b71338e2', 'HOTEL-001', 'GHIST-001',
 '2025-08-01 08:00:00', '2025-08-05 18:00:00', '2025-09-30 09:00:00',
 'entrega', 'normal', 45, 12.50, 'media', 'media',
 'Guía histórica con muchos días de proceso', 'admin'),
 
('1a07f2c2-d250-11f0-a769-4581b71338e2', 'HOTEL-001', 'GHIST-002',
 '2025-08-05 08:00:00', '2025-08-09 18:00:00', '2025-10-01 09:00:00',
 'entrega', 'normal', 28, 8.20, 'media', 'media',
 'Guía histórica con reprocesos', 'admin'),
 
('1a07f664-d250-11f0-a769-4581b71338e2', 'HOTEL-002', 'GHIST-003',
 '2025-08-10 08:00:00', '2025-08-14 18:00:00', '2025-10-02 09:00:00',
 'entrega', 'normal', 15, 4.50, 'media', 'media',
 'Guía histórica pequeña pero demorada', 'admin'),

-- =========================
-- CRÍTICAS (volumen medio, tiempos 5–6 días, alta prioridad, incidencias)
-- =========================
('G-CRIT-001', 'HOTEL-001', 'GCRIT-001',
 '2025-11-10 08:00:00', '2025-11-13 18:00:00', '2025-11-16 10:00:00',
 'entrega', 'normal', 40, 9.80, 'media', 'alta',
 'Servicio con retrabajos y reclamos de calidad', 'admin'),
 
('G-CRIT-002', 'HOTEL-001', 'GCRIT-002',
 '2025-11-10 08:00:00', '2025-11-13 18:00:00', '2025-11-16 11:00:00',
 'entrega', 'normal', 35, 8.50, 'alta', 'alta',
 'Carga crítica con prendas delicadas', 'admin'),
 
('G-CRIT-003', 'HOTEL-002', 'GCRIT-003',
 '2025-11-09 08:00:00', '2025-11-13 18:00:00', '2025-11-16 12:00:00',
 'entrega', 'normal', 50, 12.20, 'alta', 'alta',
 'Alta criticidad por cliente VIP', 'admin'),
 
('G-CRIT-004', 'HOTEL-002', 'GCRIT-004',
 '2025-11-10 08:00:00', '2025-11-13 18:00:00', '2025-11-16 13:00:00',
 'entrega', 'normal', 30, 7.10, 'media', 'alta',
 'Incidencias moderadas en mantelería', 'admin'),
 
('G-CRIT-005', 'HOTEL-003', 'GCRIT-005',
 '2025-11-10 08:00:00', '2025-11-13 18:00:00', '2025-11-16 14:00:00',
 'entrega', 'normal', 45, 10.95, 'alta', 'alta',
 'Carga crítica con múltiples no conformidades', 'admin'),

-- =========================
-- LIVIANAS (pocas prendas, 0 días de diferencia)
-- =========================
('G-LIV-001', 'HOTEL-003', 'GLIV-001',
 '2025-11-20 08:00:00', '2025-11-20 18:00:00', '2025-11-20 10:00:00',
 'entrega', 'express', 18, 4.50, 'baja', 'media',
 'Carga liviana, ciclo rápido', 'admin'),
 
('G-LIV-002', 'HOTEL-003', 'GLIV-002',
 '2025-11-20 08:00:00', '2025-11-20 18:00:00', '2025-11-20 11:00:00',
 'entrega', 'express', 12, 3.20, 'baja', 'media',
 'Pequeño lote express', 'admin'),
 
('G-LIV-003', 'HOTEL-003', 'GLIV-003',
 '2025-11-20 08:00:00', '2025-11-20 18:00:00', '2025-11-20 12:00:00',
 'entrega', 'normal', 25, 6.80, 'baja', 'media',
 'Carga liviana estándar', 'admin'),
 
('G-LIV-004', 'HOTEL-003', 'GLIV-004',
 '2025-11-20 08:00:00', '2025-11-20 18:00:00', '2025-11-20 13:00:00',
 'entrega', 'normal', 15, 4.10, 'baja', 'media',
 'Pocas prendas, baja complejidad', 'admin'),
 
('G-LIV-005', 'HOTEL-003', 'GLIV-005',
 '2025-11-20 08:00:00', '2025-11-20 18:00:00', '2025-11-20 14:00:00',
 'entrega', 'normal', 20, 5.30, 'baja', 'media',
 'Carga liviana recurrente', 'admin'),

-- =========================
-- PESADAS (muchas prendas, 2 días de procesamiento)
-- =========================
('G-PES-001', 'HOTEL-001', 'GPES-001',
 '2025-11-18 08:00:00', '2025-11-19 18:00:00', '2025-11-20 09:00:00',
 'entrega', 'normal', 120, 28.50, 'alta', 'alta',
 'Carga pesada de ropa de cama', 'admin'),
 
('G-PES-002', 'HOTEL-001', 'GPES-002',
 '2025-11-18 08:00:00', '2025-11-19 18:00:00', '2025-11-20 10:00:00',
 'entrega', 'normal', 135, 32.40, 'alta', 'alta',
 'Carga pesada con alta rotación', 'admin'),
 
('G-PES-003', 'HOTEL-002', 'GPES-003',
 '2025-11-18 08:00:00', '2025-11-19 18:00:00', '2025-11-20 11:00:00',
 'entrega', 'normal', 110, 26.90, 'alta', 'alta',
 'Carga pesada, combinación de prendas', 'admin'),
 
('G-PES-004', 'HOTEL-002', 'GPES-004',
 '2025-11-18 08:00:00', '2025-11-19 18:00:00', '2025-11-20 12:00:00',
 'entrega', 'normal', 140, 34.80, 'alta', 'alta',
 'Máxima carga del periodo', 'admin'),
 
('G-PES-005', 'HOTEL-002', 'GPES-005',
 '2025-11-18 08:00:00', '2025-11-19 18:00:00', '2025-11-20 13:00:00',
 'entrega', 'normal', 130, 30.75, 'alta', 'alta',
 'Carga pesada con alta complejidad', 'admin');
 
 commit;

-- DETALLES PARA GUIAS HISTÓRICAS
INSERT INTO guia_detalles (guia_id, tipo_prenda, cantidad, estado_prenda, tiempo_procesamiento_min, complejidad_prenda) VALUES
('1a07d558-d250-11f0-a769-4581b71338e2', 'sabana_sencilla', 20, 'optimo',   30, 'media'),
('1a07d558-d250-11f0-a769-4581b71338e2', 'toalla_banio',    15, 'manchado', 35, 'media'),
('1a07d558-d250-11f0-a769-4581b71338e2', 'funda_almohada', 10, 'manchado',  35, 'media'),

('1a07f2c2-d250-11f0-a769-4581b71338e2', 'sabana_doble',   10, 'optimo',    40, 'media'),
('1a07f2c2-d250-11f0-a769-4581b71338e2', 'toalla_banio',    8, 'optimo',    45, 'media'),
('1a07f2c2-d250-11f0-a769-4581b71338e2', 'mantel',         10, 'optimo',    42, 'alta'),

('1a07f664-d250-11f0-a769-4581b71338e2', 'sabana_sencilla', 5, 'optimo',    50, 'media'),
('1a07f664-d250-11f0-a769-4581b71338e2', 'toalla_mano',     5, 'danado',    55, 'media'),
('1a07f664-d250-11f0-a769-4581b71338e2', 'servilleta',      5, 'manchado',  52, 'alta');

-- DETALLES PARA GUIAS CRÍTICAS
INSERT INTO guia_detalles (guia_id, tipo_prenda, cantidad, estado_prenda, tiempo_procesamiento_min, complejidad_prenda) VALUES
('G-CRIT-001', 'sabana_doble', 20, 'manchado', 50, 'media'),
('G-CRIT-001', 'toalla_banio', 10, 'manchado', 50, 'media'),
('G-CRIT-001', 'mantel',       10, 'manchado', 50, 'media'),

('G-CRIT-002', 'sabana_doble', 15, 'manchado', 55, 'alta'),
('G-CRIT-002', 'toalla_banio', 10, 'danado',   58, 'alta'),
('G-CRIT-002', 'servilleta',   10, 'manchado', 57, 'alta'),

('G-CRIT-003', 'sabana_doble', 20, 'manchado', 70, 'alta'),
('G-CRIT-003', 'mantel',       15, 'danado',   72, 'alta'),
('G-CRIT-003', 'servilleta',   15, 'manchado', 73, 'alta'),

('G-CRIT-004', 'sabana_doble', 10, 'manchado', 60, 'media'),
('G-CRIT-004', 'toalla_banio', 10, 'manchado', 60, 'alta'),
('G-CRIT-004', 'servilleta',   10, 'danado',   60, 'alta'),

('G-CRIT-005', 'sabana_doble', 15, 'manchado', 70, 'alta'),
('G-CRIT-005', 'mantel',       15, 'manchado', 75, 'alta'),
('G-CRIT-005', 'servilleta',   15, 'danado',   75, 'alta');

-- DETALLES PARA GUIAS LIVIANAS
INSERT INTO guia_detalles (guia_id, tipo_prenda, cantidad, estado_prenda, tiempo_procesamiento_min, complejidad_prenda) VALUES
('G-LIV-001', 'sabana_sencilla', 8, 'optimo', 20, 'baja'),
('G-LIV-001', 'toalla_banio',    5, 'optimo', 22, 'baja'),
('G-LIV-001', 'funda_almohada',  5, 'optimo', 23, 'baja'),

('G-LIV-002', 'sabana_sencilla', 5, 'optimo', 25, 'baja'),
('G-LIV-002', 'toalla_mano',     4, 'optimo', 28, 'baja'),
('G-LIV-002', 'servilleta',      3, 'optimo', 30, 'baja'),

('G-LIV-003', 'sabana_sencilla',10, 'optimo', 28, 'baja'),
('G-LIV-003', 'toalla_banio',   10, 'optimo', 30, 'baja'),
('G-LIV-003', 'servilleta',      5, 'optimo', 32, 'baja'),

('G-LIV-004', 'sabana_sencilla', 5, 'optimo', 25, 'baja'),
('G-LIV-004', 'toalla_banio',    5, 'optimo', 27, 'baja'),
('G-LIV-004', 'funda_almohada',  5, 'optimo', 30, 'baja'),

('G-LIV-005', 'sabana_sencilla', 8, 'optimo', 28, 'baja'),
('G-LIV-005', 'toalla_banio',    7, 'optimo', 29, 'baja'),
('G-LIV-005', 'servilleta',      5, 'optimo', 30, 'baja');

-- DETALLES PARA GUIAS PESADAS
INSERT INTO guia_detalles (guia_id, tipo_prenda, cantidad, estado_prenda, tiempo_procesamiento_min, complejidad_prenda) VALUES
('G-PES-001', 'sabana_doble', 40, 'optimo', 40, 'alta'),
('G-PES-001', 'mantel',       40, 'optimo', 42, 'media'),
('G-PES-001', 'servilleta',   40, 'optimo', 38, 'media'),

('G-PES-002', 'sabana_doble', 50, 'optimo', 45, 'alta'),
('G-PES-002', 'mantel',       45, 'optimo', 48, 'alta'),
('G-PES-002', 'servilleta',   40, 'optimo', 50, 'media'),

('G-PES-003', 'sabana_doble', 35, 'optimo', 42, 'alta'),
('G-PES-003', 'mantel',       40, 'optimo', 43, 'alta'),
('G-PES-003', 'servilleta',   35, 'optimo', 43, 'media'),

('G-PES-004', 'sabana_doble', 50, 'optimo', 44, 'alta'),
('G-PES-004', 'mantel',       45, 'optimo', 45, 'alta'),
('G-PES-004', 'servilleta',   45, 'optimo', 41, 'media'),

('G-PES-005', 'sabana_doble', 45, 'optimo', 46, 'alta'),
('G-PES-005', 'mantel',       45, 'optimo', 49, 'alta'),
('G-PES-005', 'servilleta',   40, 'optimo', 50, 'media');
commit;

INSERT INTO usuarios (
    username,
    email,
    password_hash,
    nombre_completo,
    rol,
    activo
) VALUES (
    'admin',
    'admin@demo.com',
    '$2b$10$v0XUtz8kEclsBxvQ5aufhuDcQ.H8Xz7zS7t1n2Q2gAPTngICscswW',
    'Administrador Demo',
    'admin',
    TRUE
);
commit;
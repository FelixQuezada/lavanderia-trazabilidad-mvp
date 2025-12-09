-- ============================================
-- MIGRACIÓN: Agregar campo prendas_a_despachar
-- ============================================
-- Este script agrega el campo para registrar la cantidad de prendas
-- a despachar cuando la guía pasa a estado "empaquetado"
-- ============================================

USE sistema_trazabilidad_lavanderia;

-- Agregar columna prendas_a_despachar
ALTER TABLE guias_maestras
ADD COLUMN prendas_a_despachar INT DEFAULT NULL
AFTER total_prendas;

-- Actualizar datos existentes: asumir que prendas_a_despachar = total_prendas
-- para guías que ya están en estados finales (empaquetado, despacho, entrega)
UPDATE guias_maestras
SET prendas_a_despachar = total_prendas
WHERE prendas_a_despachar IS NULL 
  AND estado_actual IN ('empaquetado', 'despacho', 'entrega')
  AND total_prendas > 0;

-- Para guías en otros estados, dejar NULL (se llenará cuando pasen a empaquetado)
-- No es necesario actualizarlas ahora

-- Agregar índice para búsquedas
ALTER TABLE guias_maestras
ADD INDEX idx_prendas_despachar (prendas_a_despachar);

-- Comentario en la columna
ALTER TABLE guias_maestras
MODIFY COLUMN prendas_a_despachar INT DEFAULT NULL
COMMENT 'Cantidad de prendas a despachar (registrada en estado empaquetado)';

COMMIT;


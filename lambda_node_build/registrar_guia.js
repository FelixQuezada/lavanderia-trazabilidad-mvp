/**
 * Lambda Function: Registrar Nueva Guía
 * Endpoint: POST /guias
 * Descripción: Registra una nueva guía de lavandería con sus detalles
 */

const mysql = require('mysql2/promise');

// Configuración de base de datos desde variables de entorno
const DB_CONFIG = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sistema_trazabilidad_lavanderia',
    port: parseInt(process.env.DB_PORT || '3306')
};

exports.handler = async (event) => {
    let connection;

    try {
        // Parsear el body del evento
        let body;
        if (typeof event.body === 'string') {
            body = JSON.parse(event.body);
        } else {
            body = event.body || {};
        }

        // Validar campos obligatorios
        const requiredFields = ['hotel_id', 'numero_guia', 'fecha_recepcion',
            'fecha_entrega_prometida', 'detalles'];

        const missingFields = requiredFields.filter(field => !body[field]);
        if (missingFields.length > 0) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: 'Campos faltantes',
                    campos_requeridos: missingFields
                })
            };
        }

        // Conectar a la base de datos
        connection = await mysql.createConnection(DB_CONFIG);

        // Calcular total de prendas
        const totalPrendas = body.detalles.reduce((sum, detalle) =>
            sum + (detalle.cantidad || 0), 0);

        // Insertar guía maestra
        const [guiaResult] = await connection.execute(
            `INSERT INTO guias_maestras (
                hotel_id, numero_guia, fecha_recepcion, 
                fecha_entrega_prometida, estado_actual, tipo_servicio,
                total_prendas, peso_total_kg, complejidad_estimada,
                prioridad_cliente, observaciones, usuario_registro
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                body.hotel_id,
                body.numero_guia,
                body.fecha_recepcion,
                body.fecha_entrega_prometida,
                body.estado_actual || 'recepcion',
                body.tipo_servicio || 'normal',
                totalPrendas,
                body.peso_total_kg || null,
                body.complejidad_estimada || 'media',
                body.prioridad_cliente || 'media',
                body.observaciones || null,
                body.usuario_registro || 'lambda_api'
            ]
        );

        // Obtener el guia_id (puede ser UUID generado por MySQL)
        let guiaId;
        if (guiaResult.insertId) {
            // Si hay insertId, obtener el UUID
            const [guiaRows] = await connection.execute(
                'SELECT guia_id FROM guias_maestras WHERE numero_guia = ?',
                [body.numero_guia]
            );
            guiaId = guiaRows[0]?.guia_id;
        } else {
            // Si no hay insertId, buscar por número de guía
            const [guiaRows] = await connection.execute(
                'SELECT guia_id FROM guias_maestras WHERE numero_guia = ?',
                [body.numero_guia]
            );
            guiaId = guiaRows[0]?.guia_id;
        }

        // Insertar detalles de prendas
        const detallesInsertados = [];
        for (const detalle of body.detalles) {
            await connection.execute(
                `INSERT INTO guia_detalles (
                    guia_id, tipo_prenda, cantidad, estado_prenda,
                    tiempo_procesamiento_min, complejidad_prenda
                ) VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    guiaId,
                    detalle.tipo_prenda,
                    detalle.cantidad || 1,
                    detalle.estado_prenda || 'optimo',
                    detalle.tiempo_procesamiento_min || null,
                    detalle.complejidad_prenda || 'media'
                ]
            );
            detallesInsertados.push(guiaId);
        }

        // Registrar evento inicial de trazabilidad
        await connection.execute(
            `INSERT INTO eventos_trazabilidad (
                guia_id, estado_anterior, estado_nuevo, usuario, observacion
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                guiaId,
                null,
                body.estado_actual || 'recepcion',
                body.usuario_registro || 'lambda_api',
                'Guía recibida en recepción'
            ]
        );

        // Actualizar total_prendas en la guía maestra
        await connection.execute(
            'UPDATE guias_maestras SET total_prendas = ? WHERE guia_id = ?',
            [totalPrendas, guiaId]
        );

        await connection.commit();

        // Obtener la guía completa para respuesta
        const [guiaCompleta] = await connection.execute(
            `SELECT g.*, h.nombre as hotel_nombre, h.codigo_hotel
             FROM guias_maestras g
             JOIN hoteles h ON g.hotel_id = h.hotel_id
             WHERE g.guia_id = ?`,
            [guiaId]
        );

        return {
            statusCode: 201,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                mensaje: 'Guía registrada exitosamente',
                guia_id: guiaId,
                guia: guiaCompleta[0],
                detalles_insertados: detallesInsertados.length
            })
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: error.name === 'Error' ? 'Error de base de datos' : 'Error interno del servidor',
                mensaje: error.message
            })
        };
    } finally {
        if (connection) {
            await connection.end();
        }
    }
};


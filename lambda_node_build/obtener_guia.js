/**
 * Lambda Function: Obtener Guía por ID
 * Endpoint: GET /guias/{id}
 * Descripción: Obtiene los detalles completos de una guía incluyendo sus prendas y eventos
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
        // Obtener el ID de la guía desde los pathParameters
        const guiaId = event.pathParameters?.id;

        if (!guiaId) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: 'ID de guía no proporcionado'
                })
            };
        }

        // Conectar a la base de datos
        connection = await mysql.createConnection(DB_CONFIG);

        // Obtener información de la guía con datos del hotel
        const [guiaRows] = await connection.execute(
            `SELECT g.*, h.nombre as hotel_nombre, h.codigo_hotel, h.categoria
             FROM guias_maestras g
             JOIN hoteles h ON g.hotel_id = h.hotel_id
             WHERE g.guia_id = ? OR g.numero_guia = ?`,
            [guiaId, guiaId]
        );

        if (guiaRows.length === 0) {
            return {
                statusCode: 404,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: 'Guía no encontrada'
                })
            };
        }

        const guia = guiaRows[0];

        // Obtener detalles de prendas
        const [detalles] = await connection.execute(
            `SELECT * FROM guia_detalles
             WHERE guia_id = ?
             ORDER BY tipo_prenda`,
            [guia.guia_id]
        );

        // Obtener eventos de trazabilidad
        const [eventos] = await connection.execute(
            `SELECT * FROM eventos_trazabilidad
             WHERE guia_id = ?
             ORDER BY fecha_evento ASC`,
            [guia.guia_id]
        );

        // Obtener cluster asignado si existe
        const [clusterRows] = await connection.execute(
            `SELECT gc.*, c.nombre_cluster, c.descripcion
             FROM guias_clusters gc
             JOIN clusters_resultados c ON gc.cluster_id = c.cluster_id
             WHERE gc.guia_id = ?
             ORDER BY gc.fecha_asignacion DESC
             LIMIT 1`,
            [guia.guia_id]
        );

        const cluster = clusterRows.length > 0 ? clusterRows[0] : null;

        // Construir respuesta completa
        const respuesta = {
            guia: guia,
            detalles_prendas: detalles,
            eventos_trazabilidad: eventos,
            cluster_asignado: cluster
        };

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify(respuesta)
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


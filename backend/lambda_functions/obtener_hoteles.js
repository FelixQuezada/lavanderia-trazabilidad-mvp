/**
 * Lambda Function: Obtener Lista de Hoteles
 * Endpoint: GET /hoteles
 * Descripción: Obtiene la lista de hoteles disponibles para usar en formularios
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
        // Conectar a la base de datos
        connection = await mysql.createConnection(DB_CONFIG);

        // Obtener lista de hoteles activos
        const [hoteles] = await connection.execute(
            `SELECT hotel_id, codigo_hotel, nombre, categoria, contrato_activo
             FROM hoteles
             WHERE contrato_activo = TRUE
             ORDER BY nombre ASC`
        );

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                hoteles: hoteles,
                total: hoteles.length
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
                error: 'Error de base de datos',
                mensaje: error.message
            })
        };
    } finally {
        if (connection) {
            await connection.end();
        }
    }
};


/**
 * Lambda Function: Dashboard Resumen
 * Endpoint: GET /dashboards/resumen
 * Descripción: Obtiene indicadores y métricas para el dashboard de demo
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

        // 1. Total de guías por estado
        const [guiasPorEstado] = await connection.execute(
            `SELECT estado_actual, COUNT(*) as total
             FROM guias_maestras
             GROUP BY estado_actual
             ORDER BY total DESC`
        );

        // 2. Total de guías por hotel
        const [guiasPorHotel] = await connection.execute(
            `SELECT h.codigo_hotel, h.nombre, COUNT(g.guia_id) as total_guias
             FROM hoteles h
             LEFT JOIN guias_maestras g ON h.hotel_id = g.hotel_id
             GROUP BY h.hotel_id, h.codigo_hotel, h.nombre
             ORDER BY total_guias DESC`
        );

        // 3. Métricas generales
        const [metricasGenerales] = await connection.execute(
            `SELECT 
                COUNT(*) as total_guias,
                SUM(total_prendas) as total_prendas,
                SUM(peso_total_kg) as peso_total_kg,
                COUNT(DISTINCT hotel_id) as total_hoteles
             FROM guias_maestras`
        );

        // 4. Guías entregadas vs pendientes
        const [estadoEntregas] = await connection.execute(
            `SELECT 
                COUNT(CASE WHEN estado_actual = 'entregado' THEN 1 END) as entregadas,
                COUNT(CASE WHEN estado_actual != 'entregado' THEN 1 END) as pendientes
             FROM guias_maestras`
        );

        // 5. Tipos de prendas más procesadas
        const [prendasMasProcesadas] = await connection.execute(
            `SELECT tipo_prenda, SUM(cantidad) as total_cantidad
             FROM guia_detalles
             GROUP BY tipo_prenda
             ORDER BY total_cantidad DESC
             LIMIT 10`
        );

        // 6. Tiempo promedio de procesamiento por complejidad
        const [tiempoPorComplejidad] = await connection.execute(
            `SELECT 
                complejidad_estimada,
                AVG(DATEDIFF(fecha_entrega_real, fecha_recepcion)) as dias_promedio,
                COUNT(*) as cantidad
             FROM guias_maestras
             WHERE fecha_entrega_real IS NOT NULL
             GROUP BY complejidad_estimada`
        );

        // 7. Clusters activos
        const [clustersActivos] = await connection.execute(
            `SELECT 
                c.cluster_id,
                c.nombre_cluster,
                c.descripcion,
                c.total_guias as total_guias_cluster,
                COUNT(DISTINCT gc.guia_id) as total_guias_asignadas
             FROM clusters_resultados c
             LEFT JOIN guias_clusters gc ON c.cluster_id = gc.cluster_id
             GROUP BY c.cluster_id, c.nombre_cluster, c.descripcion, c.total_guias
             ORDER BY c.cluster_id ASC`
        );

        // Construir respuesta
        const respuesta = {
            metricas_generales: metricasGenerales[0] || {},
            guias_por_estado: guiasPorEstado,
            guias_por_hotel: guiasPorHotel,
            estado_entregas: estadoEntregas[0] || {},
            prendas_mas_procesadas: prendasMasProcesadas,
            tiempo_por_complejidad: tiempoPorComplejidad,
            clusters_activos: clustersActivos
        };

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': '*',
                'Access-Control-Allow-Methods': 'GET,OPTIONS'
            },
            body: JSON.stringify(respuesta)
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': '*',
                'Access-Control-Allow-Methods': 'GET,OPTIONS'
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


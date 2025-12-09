"""
Lambda Function: Dashboard Resumen
Endpoint: GET /dashboards/resumen
Descripción: Obtiene indicadores y métricas para el dashboard de demo
"""

import json
import os
import pymysql

# Configuración de base de datos desde variables de entorno
DB_HOST = os.environ.get('DB_HOST', 'localhost')
DB_USER = os.environ.get('DB_USER', 'admin')
DB_PASSWORD = os.environ.get('DB_PASSWORD', '')
DB_NAME = os.environ.get('DB_NAME', 'sistema_trazabilidad_lavanderia')
DB_PORT = int(os.environ.get('DB_PORT', 3306))


def lambda_handler(event, context):
    """
    Maneja la petición GET para obtener el resumen del dashboard
    """
    try:
        # Conectar a la base de datos
        connection = pymysql.connect(
            host=DB_HOST,
            user=DB_USER,
            password=DB_PASSWORD,
            database=DB_NAME,
            port=DB_PORT,
            cursorclass=pymysql.cursors.DictCursor
        )

        try:
            with connection.cursor() as cursor:
                # 1. Total de guías por estado
                cursor.execute("""
                    SELECT estado_actual, COUNT(*) as total
                    FROM guias_maestras
                    GROUP BY estado_actual
                    ORDER BY total DESC
                """)
                guias_por_estado = cursor.fetchall()

                # 2. Total de guías por hotel
                cursor.execute("""
                    SELECT h.codigo_hotel, h.nombre, COUNT(g.guia_id) as total_guias
                    FROM hoteles h
                    LEFT JOIN guias_maestras g ON h.hotel_id = g.hotel_id
                    GROUP BY h.hotel_id, h.codigo_hotel, h.nombre
                    ORDER BY total_guias DESC
                """)
                guias_por_hotel = cursor.fetchall()

                # 3. Métricas generales
                cursor.execute("""
                    SELECT 
                        COUNT(*) as total_guias,
                        SUM(total_prendas) as total_prendas,
                        SUM(peso_total_kg) as peso_total_kg,
                        COUNT(DISTINCT hotel_id) as total_hoteles
                    FROM guias_maestras
                """)
                metricas_generales = cursor.fetchone()

                # 4. Guías entregadas vs pendientes
                cursor.execute("""
                    SELECT 
                        COUNT(CASE WHEN estado_actual = 'entregado' THEN 1 END) as entregadas,
                        COUNT(CASE WHEN estado_actual != 'entregado' THEN 1 END) as pendientes
                    FROM guias_maestras
                """)
                estado_entregas = cursor.fetchone()

                # 5. Tipos de prendas más procesadas
                cursor.execute("""
                    SELECT tipo_prenda, SUM(cantidad) as total_cantidad
                    FROM guia_detalles
                    GROUP BY tipo_prenda
                    ORDER BY total_cantidad DESC
                    LIMIT 10
                """)
                prendas_mas_procesadas = cursor.fetchall()

                # 6. Tiempo promedio de procesamiento por complejidad
                cursor.execute("""
                    SELECT 
                        complejidad_estimada,
                        AVG(DATEDIFF(fecha_entrega_real, fecha_recepcion)) as dias_promedio,
                        COUNT(*) as cantidad
                    FROM guias_maestras
                    WHERE fecha_entrega_real IS NOT NULL
                    GROUP BY complejidad_estimada
                """)
                tiempo_por_complejidad = cursor.fetchall()

                # 7. Clusters activos
                cursor.execute("""
                    SELECT 
                        c.cluster_id,
                        c.nombre_cluster,
                        c.descripcion,
                        COUNT(gc.guia_id) as total_guias_asignadas
                    FROM clusters_resultados c
                    LEFT JOIN guias_clusters gc ON c.cluster_id = gc.cluster_id
                    GROUP BY c.cluster_id, c.nombre_cluster, c.descripcion
                    ORDER BY total_guias_asignadas DESC
                """)
                clusters_activos = cursor.fetchall()

                # Construir respuesta
                respuesta = {
                    'metricas_generales': metricas_generales,
                    'guias_por_estado': guias_por_estado,
                    'guias_por_hotel': guias_por_hotel,
                    'estado_entregas': estado_entregas,
                    'prendas_mas_procesadas': prendas_mas_procesadas,
                    'tiempo_por_complejidad': tiempo_por_complejidad,
                    'clusters_activos': clusters_activos,
                    'fecha_consulta': str(cursor.connection.cursor().execute("SELECT NOW()"))
                }

                return {
                    'statusCode': 200,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps(respuesta, default=str)
                }

        finally:
            connection.close()

    except pymysql.Error as e:
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Error de base de datos',
                'mensaje': str(e)
            })
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Error interno del servidor',
                'mensaje': str(e)
            })
        }

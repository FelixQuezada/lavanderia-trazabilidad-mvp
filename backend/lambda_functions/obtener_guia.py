"""
Lambda Function: Obtener Guía por ID
Endpoint: GET /guias/{id}
Descripción: Obtiene los detalles completos de una guía incluyendo sus prendas y eventos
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
    Maneja la petición GET para obtener una guía por ID
    """
    try:
        # Obtener el ID de la guía desde los pathParameters
        guia_id = event.get('pathParameters', {}).get('id')

        if not guia_id:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'ID de guía no proporcionado'
                })
            }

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
                # Obtener información de la guía con datos del hotel
                cursor.execute("""
                    SELECT g.*, h.nombre as hotel_nombre, h.codigo_hotel, h.categoria
                    FROM guias_maestras g
                    JOIN hoteles h ON g.hotel_id = h.hotel_id
                    WHERE g.guia_id = %s OR g.numero_guia = %s
                """, (guia_id, guia_id))

                guia = cursor.fetchone()

                if not guia:
                    return {
                        'statusCode': 404,
                        'headers': {
                            'Content-Type': 'application/json',
                            'Access-Control-Allow-Origin': '*'
                        },
                        'body': json.dumps({
                            'error': 'Guía no encontrada'
                        })
                    }

                # Obtener detalles de prendas
                cursor.execute("""
                    SELECT * FROM guia_detalles
                    WHERE guia_id = %s
                    ORDER BY tipo_prenda
                """, (guia['guia_id'],))
                detalles = cursor.fetchall()

                # Obtener eventos de trazabilidad
                cursor.execute("""
                    SELECT * FROM eventos_trazabilidad
                    WHERE guia_id = %s
                    ORDER BY fecha_evento ASC
                """, (guia['guia_id'],))
                eventos = cursor.fetchall()

                # Obtener cluster asignado si existe
                cursor.execute("""
                    SELECT gc.*, c.nombre_cluster, c.descripcion
                    FROM guias_clusters gc
                    JOIN clusters_resultados c ON gc.cluster_id = c.cluster_id
                    WHERE gc.guia_id = %s
                    ORDER BY gc.fecha_asignacion DESC
                    LIMIT 1
                """, (guia['guia_id'],))
                cluster = cursor.fetchone()

                # Construir respuesta completa
                respuesta = {
                    'guia': guia,
                    'detalles_prendas': detalles,
                    'eventos_trazabilidad': eventos,
                    'cluster_asignado': cluster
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

"""
Lambda Function: Registrar Nueva Guía
Endpoint: POST /guias
Descripción: Registra una nueva guía de lavandería con sus detalles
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
    Maneja la petición POST para registrar una nueva guía
    """
    try:
        # Parsear el body del evento
        if isinstance(event.get('body'), str):
            body = json.loads(event['body'])
        else:
            body = event.get('body', {})

        # Validar campos obligatorios
        required_fields = ['hotel_id', 'numero_guia', 'fecha_recepcion',
                           'fecha_entrega_prometida', 'detalles']

        missing_fields = [
            field for field in required_fields if field not in body]
        if missing_fields:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Campos faltantes',
                    'campos_requeridos': missing_fields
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
                # Insertar guía maestra
                guia_sql = """
                    INSERT INTO guias_maestras (
                        hotel_id, numero_guia, fecha_recepcion, 
                        fecha_entrega_prometida, estado_actual, tipo_servicio,
                        total_prendas, peso_total_kg, complejidad_estimada,
                        prioridad_cliente, observaciones, usuario_registro
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """

                total_prendas = sum(detalle.get('cantidad', 0)
                                    for detalle in body['detalles'])

                cursor.execute(guia_sql, (
                    body['hotel_id'],
                    body['numero_guia'],
                    body['fecha_recepcion'],
                    body['fecha_entrega_prometida'],
                    body.get('estado_actual', 'recepcion'),
                    body.get('tipo_servicio', 'normal'),
                    total_prendas,
                    body.get('peso_total_kg'),
                    body.get('complejidad_estimada', 'media'),
                    body.get('prioridad_cliente', 'media'),
                    body.get('observaciones'),
                    body.get('usuario_registro', 'lambda_api')
                ))

                guia_id = cursor.lastrowid
                if not guia_id:
                    # Si no hay lastrowid, obtener el UUID generado
                    cursor.execute("SELECT guia_id FROM guias_maestras WHERE numero_guia = %s",
                                   (body['numero_guia'],))
                    guia_result = cursor.fetchone()
                    guia_id = guia_result['guia_id'] if guia_result else None

                # Insertar detalles de prendas
                detalles_insertados = []
                for detalle in body['detalles']:
                    detalle_sql = """
                        INSERT INTO guia_detalles (
                            guia_id, tipo_prenda, cantidad, estado_prenda,
                            tiempo_procesamiento_min, complejidad_prenda
                        ) VALUES (%s, %s, %s, %s, %s, %s)
                    """

                    cursor.execute(detalle_sql, (
                        guia_id,
                        detalle['tipo_prenda'],
                        detalle.get('cantidad', 1),
                        detalle.get('estado_prenda', 'optimo'),
                        detalle.get('tiempo_procesamiento_min'),
                        detalle.get('complejidad_prenda', 'media')
                    ))
                    detalles_insertados.append(cursor.lastrowid)

                # Registrar evento inicial de trazabilidad
                evento_sql = """
                    INSERT INTO eventos_trazabilidad (
                        guia_id, estado_anterior, estado_nuevo, usuario, observacion
                    ) VALUES (%s, %s, %s, %s, %s)
                """

                cursor.execute(evento_sql, (
                    guia_id,
                    None,
                    body.get('estado_actual', 'recepcion'),
                    body.get('usuario_registro', 'lambda_api'),
                    'Guía registrada mediante API'
                ))

                # Actualizar total_prendas en la guía maestra
                cursor.execute(
                    "UPDATE guias_maestras SET total_prendas = %s WHERE guia_id = %s",
                    (total_prendas, guia_id)
                )

                connection.commit()

                # Obtener la guía completa para respuesta
                cursor.execute("""
                    SELECT g.*, h.nombre as hotel_nombre, h.codigo_hotel
                    FROM guias_maestras g
                    JOIN hoteles h ON g.hotel_id = h.hotel_id
                    WHERE g.guia_id = %s
                """, (guia_id,))
                guia_completa = cursor.fetchone()

                return {
                    'statusCode': 201,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({
                        'mensaje': 'Guía registrada exitosamente',
                        'guia_id': guia_id,
                        'guia': guia_completa,
                        'detalles_insertados': len(detalles_insertados)
                    }, default=str)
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

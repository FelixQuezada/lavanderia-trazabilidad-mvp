/**
 * Lambda Function: Actualizar Estado de Guía
 * Endpoint: PUT /guias/{id}/estado
 * Descripción: Actualiza el estado de una guía con validación del orden del workflow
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

// Definir el orden del workflow
const WORKFLOW_ESTADOS = [
    'recepcion',
    'clasificacion',
    'lavado',
    'secado',
    'planchado',
    'control_calidad',
    'empaquetado',
    'despacho',
    'entrega'
];

// Estados especiales que pueden ocurrir en cualquier momento
const ESTADOS_ESPECIALES = ['incidencia'];

/**
 * Valida si el cambio de estado es válido según el workflow
 */
function validarCambioEstado(estadoActual, estadoNuevo) {
    // Permitir estados especiales en cualquier momento
    if (ESTADOS_ESPECIALES.includes(estadoNuevo)) {
        return { valido: true, mensaje: 'Estado especial permitido' };
    }

    // No permitir cambiar al mismo estado
    if (estadoActual === estadoNuevo) {
        return { valido: false, mensaje: 'La guía ya se encuentra en este estado' };
    }

    const indiceActual = WORKFLOW_ESTADOS.indexOf(estadoActual);
    const indiceNuevo = WORKFLOW_ESTADOS.indexOf(estadoNuevo);

    // Si el estado actual no está en el workflow, permitir cualquier cambio
    if (indiceActual === -1) {
        return { valido: true, mensaje: 'Estado actual no está en workflow, cambio permitido' };
    }

    // Permitir avanzar al siguiente estado
    if (indiceNuevo === indiceActual + 1) {
        return { valido: true, mensaje: 'Avance válido al siguiente estado' };
    }

    // Permitir retroceder un estado (para correcciones)
    if (indiceNuevo === indiceActual - 1) {
        return { valido: true, mensaje: 'Retroceso permitido para corrección' };
    }

    // No permitir saltos de estados
    if (indiceNuevo > indiceActual + 1) {
        return {
            valido: false,
            mensaje: `No se puede saltar estados. El siguiente estado válido es: ${WORKFLOW_ESTADOS[indiceActual + 1]}`
        };
    }

    // Permitir retroceder más de un estado solo si es para incidencia
    if (indiceNuevo < indiceActual - 1) {
        return {
            valido: false,
            mensaje: `No se puede retroceder más de un estado. Use 'incidencia' si hay un problema.`
        };
    }

    return { valido: false, mensaje: 'Cambio de estado no válido' };
}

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
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': '*',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
                },
                body: JSON.stringify({
                    error: 'ID de guía no proporcionado'
                })
            };
        }

        // Parsear el body del evento
        let body;
        if (typeof event.body === 'string') {
            body = JSON.parse(event.body);
        } else {
            body = event.body || {};
        }

        // Validar campos obligatorios
        if (!body.estado_nuevo) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': '*',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
                },
                body: JSON.stringify({
                    error: 'Campo estado_nuevo es requerido'
                })
            };
        }

        const estadoNuevo = body.estado_nuevo;
        const observacion = body.observacion || '';
        const usuario = body.usuario || event.requestContext?.authorizer?.username || 'sistema';

        // Validar que el estado nuevo sea válido
        if (!WORKFLOW_ESTADOS.includes(estadoNuevo) && !ESTADOS_ESPECIALES.includes(estadoNuevo)) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: 'Estado inválido',
                    estados_validos: [...WORKFLOW_ESTADOS, ...ESTADOS_ESPECIALES]
                })
            };
        }

        // Conectar a la base de datos
        connection = await mysql.createConnection(DB_CONFIG);

        // Obtener el estado actual de la guía y total_prendas
        const [guiaRows] = await connection.execute(
            'SELECT guia_id, estado_actual, numero_guia, total_prendas FROM guias_maestras WHERE guia_id = ? OR numero_guia = ?',
            [guiaId, guiaId]
        );

        if (guiaRows.length === 0) {
            return {
                statusCode: 404,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': '*',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'                },
                body: JSON.stringify({
                    error: 'Guía no encontrada'
                })
            };
        }

        const guia = guiaRows[0];
        const estadoActual = guia.estado_actual;
        
        // Validar prendas_a_despachar si el estado es despacho (cambio desde empaquetado)
        let prendasADespachar = body.prendas_a_despachar;
        if (estadoNuevo === 'despacho' && estadoActual === 'empaquetado') {
            if (prendasADespachar === undefined || prendasADespachar === null || prendasADespachar === '') {
                return {
                    statusCode: 400,
                    headers: {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': '*',
                        'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
                    },
                    body: JSON.stringify({
                        error: 'El campo prendas_a_despachar es requerido cuando se cambia de empaquetado a despacho'
                    })
                };
            }
            
            prendasADespachar = parseInt(prendasADespachar);
            if (isNaN(prendasADespachar) || prendasADespachar < 0) {
                return {
                    statusCode: 400,
                    headers: {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': '*',
                        'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
                    },
                    body: JSON.stringify({
                        error: 'prendas_a_despachar debe ser un número válido mayor o igual a 0'
                    })
                };
            }
            
            if (prendasADespachar > guia.total_prendas) {
                return {
                    statusCode: 400,
                    headers: {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': '*',
                        'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
                    },
                    body: JSON.stringify({
                        error: `prendas_a_despachar (${prendasADespachar}) no puede ser mayor que total_prendas (${guia.total_prendas})`
                    })
                };
            }
        }

        // Validar el cambio de estado
        const validacion = validarCambioEstado(estadoActual, estadoNuevo);
        if (!validacion.valido) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': '*',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
                },
                body: JSON.stringify({
                    error: 'Cambio de estado no válido',
                    mensaje: validacion.mensaje,
                    estado_actual: estadoActual,
                    estado_solicitado: estadoNuevo
                })
            };
        }

        // Iniciar transacción
        await connection.beginTransaction();

        // Actualizar el estado de la guía
        let updateQuery = 'UPDATE guias_maestras SET estado_actual = ?, updated_at = CURRENT_TIMESTAMP';
        let updateParams = [estadoNuevo];
        
        // Si el estado es 'despacho' (cambio desde empaquetado), actualizar prendas_a_despachar
        if (estadoNuevo === 'despacho' && estadoActual === 'empaquetado' && prendasADespachar !== undefined && prendasADespachar !== null) {
            updateQuery += ', prendas_a_despachar = ?';
            updateParams.push(prendasADespachar);
        }
        
        // Si el estado es 'entrega', actualizar fecha_entrega_real
        if (estadoNuevo === 'entrega') {
            updateQuery += ', fecha_entrega_real = CURRENT_TIMESTAMP';
        }
        
        updateQuery += ' WHERE guia_id = ?';
        updateParams.push(guia.guia_id);
        
        await connection.execute(updateQuery, updateParams);

        // Registrar el evento de trazabilidad
        await connection.execute(
            `INSERT INTO eventos_trazabilidad (
                guia_id, estado_anterior, estado_nuevo, usuario, observacion
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                guia.guia_id,
                estadoActual,
                estadoNuevo,
                usuario,
                observacion || `Cambio de estado: ${estadoActual} → ${estadoNuevo}`
            ]
        );

        // Confirmar transacción
        await connection.commit();

        // Obtener la guía actualizada
        const [guiaActualizada] = await connection.execute(
            `SELECT g.*, h.nombre as hotel_nombre, h.codigo_hotel
             FROM guias_maestras g
             JOIN hoteles h ON g.hotel_id = h.hotel_id
             WHERE g.guia_id = ?`,
            [guia.guia_id]
        );

        // Obtener el último evento registrado
        const [ultimoEvento] = await connection.execute(
            `SELECT * FROM eventos_trazabilidad
             WHERE guia_id = ?
             ORDER BY fecha_evento DESC
             LIMIT 1`,
            [guia.guia_id]
        );

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': '*',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
            },
            body: JSON.stringify({
                mensaje: 'Estado actualizado exitosamente',
                guia: guiaActualizada[0],
                evento: ultimoEvento[0],
                validacion: validacion
            })
        };

    } catch (error) {
        console.error('Error:', error);
        
        // Rollback en caso de error
        if (connection) {
            await connection.rollback();
        }

        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': '*',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
            },
            body: JSON.stringify({
                error: 'Error interno del servidor',
                mensaje: error.message
            })
        };
    } finally {
        if (connection) {
            await connection.end();
        }
    }
};


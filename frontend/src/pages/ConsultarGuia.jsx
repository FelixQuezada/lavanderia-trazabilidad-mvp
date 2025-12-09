import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import './ConsultarGuia.css';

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

const ESTADOS_ESPECIALES = ['incidencia'];

// Nombres amigables para los estados
const ESTADOS_NOMBRES = {
    recepcion: 'Recepción',
    clasificacion: 'Clasificación',
    lavado: 'Lavado',
    secado: 'Secado',
    planchado: 'Planchado',
    control_calidad: 'Control de Calidad',
    empaquetado: 'Empaquetado',
    despacho: 'Despacho',
    entrega: 'Entrega',
    incidencia: 'Incidencia'
};

const ConsultarGuia = () => {
    const [guiaId, setGuiaId] = useState('');
    const [guia, setGuia] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [cambiandoEstado, setCambiandoEstado] = useState(false);
    const [estadoSeleccionado, setEstadoSeleccionado] = useState('');
    const [observacionEstado, setObservacionEstado] = useState('');
    const [prendasADespachar, setPrendasADespachar] = useState('');
    const { user } = useAuth();

    const buscarGuia = async () => {
        if (!guiaId.trim()) {
            setError('Por favor ingresa un ID o número de guía');
            return;
        }

        setLoading(true);
        setError('');
        setGuia(null);
        setEstadoSeleccionado('');
        setObservacionEstado('');
        setPrendasADespachar('');

        try {
            const response = await api.get(`/guias/${guiaId}`);
            setGuia(response.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Guía no encontrada');
        } finally {
            setLoading(false);
        }
    };

    const obtenerEstadosDisponibles = () => {
        if (!guia) return [];
        
        const estadoActual = guia.guia.estado_actual;
        const indiceActual = WORKFLOW_ESTADOS.indexOf(estadoActual);
        
        // Si está en incidencia, puede volver al estado anterior o avanzar
        if (estadoActual === 'incidencia') {
            return [...WORKFLOW_ESTADOS, ...ESTADOS_ESPECIALES];
        }
        
        // Estados disponibles: siguiente, anterior (para corrección), e incidencia
        const estadosDisponibles = [];
        
        if (indiceActual >= 0) {
            // Puede avanzar al siguiente
            if (indiceActual < WORKFLOW_ESTADOS.length - 1) {
                estadosDisponibles.push(WORKFLOW_ESTADOS[indiceActual + 1]);
            }
            // Puede retroceder uno (para corrección)
            if (indiceActual > 0) {
                estadosDisponibles.push(WORKFLOW_ESTADOS[indiceActual - 1]);
            }
        }
        
        // Siempre puede marcar como incidencia
        estadosDisponibles.push('incidencia');
        
        return estadosDisponibles;
    };

    const cambiarEstado = async () => {
        if (!estadoSeleccionado) {
            setError('Por favor selecciona un estado');
            return;
        }

        if (!guia || !guia.guia || !guia.guia.guia_id) {
            setError('No se pudo obtener el ID de la guía');
            return;
        }

        // Validar prendas_a_despachar si el estado es despacho y el estado actual es empaquetado
        if (estadoSeleccionado === 'despacho' && guia.guia.estado_actual === 'empaquetado') {
            const prendas = parseInt(prendasADespachar);
            if (!prendasADespachar || isNaN(prendas) || prendas < 0) {
                setError('Por favor ingresa una cantidad válida de prendas a despachar');
                return;
            }
            if (prendas > guia.guia.total_prendas) {
                setError(`La cantidad de prendas a despachar (${prendas}) no puede ser mayor que el total de prendas (${guia.guia.total_prendas})`);
                return;
            }
        }

        setCambiandoEstado(true);
        setError('');

        try {
            console.log('Cambiando estado:', {
                guiaId: guia.guia.guia_id,
                estadoNuevo: estadoSeleccionado,
                estadoActual: guia.guia.estado_actual,
                prendasADespachar: estadoSeleccionado === 'empaquetado' ? parseInt(prendasADespachar) : undefined
            });

            const requestBody = {
                estado_nuevo: estadoSeleccionado,
                observacion: observacionEstado,
                usuario: user?.username || 'usuario'
            };

            // Agregar prendas_a_despachar solo si el estado es despacho y el actual es empaquetado
            if (estadoSeleccionado === 'despacho' && guia.guia.estado_actual === 'empaquetado') {
                requestBody.prendas_a_despachar = parseInt(prendasADespachar);
            }

            const response = await api.put(`/guias/${guia.guia.guia_id}/estado`, requestBody);

            console.log('Estado actualizado:', response.data);

            // Limpiar formulario
            setEstadoSeleccionado('');
            setObservacionEstado('');
            setPrendasADespachar('');
            
            // Recargar la guía completa para obtener el historial actualizado
            const guiaIdTemp = guiaId || guia.guia.guia_id || guia.guia.numero_guia;
            const responseGuia = await api.get(`/guias/${guiaIdTemp}`);
            setGuia(responseGuia.data);
        } catch (err) {
            console.error('Error al cambiar estado:', err);
            const errorMessage = err.response?.data?.error || 
                                err.response?.data?.mensaje || 
                                err.message || 
                                'Error al cambiar estado';
            setError(errorMessage);
        } finally {
            setCambiandoEstado(false);
        }
    };

    const obtenerIndiceEstado = (estado) => {
        return WORKFLOW_ESTADOS.indexOf(estado);
    };

    const esEstadoCompletado = (estado) => {
        if (!guia) return false;
        const estadoActual = guia.guia.estado_actual;
        const indiceEstado = obtenerIndiceEstado(estado);
        const indiceActual = obtenerIndiceEstado(estadoActual);
        
        if (indiceEstado === -1 || indiceActual === -1) return false;
        return indiceEstado < indiceActual;
    };

    const esEstadoActual = (estado) => {
        if (!guia) return false;
        return guia.guia.estado_actual === estado;
    };

    return (
        <div className="consultar-guia">
            <h2>Consultar Guía</h2>

            <div className="search-container">
                <input
                    type="text"
                    value={guiaId}
                    onChange={(e) => setGuiaId(e.target.value)}
                    placeholder="Ingresa el ID o número de guía (ej: GUI-2024-001)"
                    className="search-input"
                    onKeyPress={(e) => e.key === 'Enter' && buscarGuia()}
                />
                <button onClick={buscarGuia} className="btn-primary" disabled={loading}>
                    {loading ? 'Buscando...' : 'Buscar'}
                </button>
            </div>

            {error && <div className="error-message">{error}</div>}

            {guia && (
                <div className="guia-detalle">
                    <div className="guia-header">
                        <h3>Guía: {guia.guia.numero_guia}</h3>
                        <span className={`estado-badge estado-${guia.guia.estado_actual}`}>
                            {ESTADOS_NOMBRES[guia.guia.estado_actual] || guia.guia.estado_actual.toUpperCase()}
                        </span>
                    </div>

                    {/* Workflow Visual */}
                    <div className="workflow-section">
                        <h4>Workflow de Trazabilidad</h4>
                        <div className="workflow-timeline">
                            {WORKFLOW_ESTADOS.map((estado, index) => {
                                const completado = esEstadoCompletado(estado);
                                const actual = esEstadoActual(estado);
                                const esUltimo = index === WORKFLOW_ESTADOS.length - 1;
                                
                                return (
                                    <div key={estado} className="workflow-step-container">
                                        <div className={`workflow-step ${completado ? 'completado' : ''} ${actual ? 'actual' : ''} ${!completado && !actual ? 'pendiente' : ''}`}>
                                            <div className="workflow-step-icon">
                                                {completado ? '✓' : actual ? '●' : index + 1}
                                            </div>
                                            <div className="workflow-step-label">
                                                {ESTADOS_NOMBRES[estado]}
                                            </div>
                                        </div>
                                        {!esUltimo && (
                                            <div className={`workflow-connector ${completado ? 'completado' : ''}`}></div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        
                        {guia.guia.estado_actual === 'incidencia' && (
                            <div className="incidencia-alert">
                                ⚠️ Esta guía tiene una incidencia. Revise el historial para más detalles.
                            </div>
                        )}
                    </div>

                    {/* Cambiar Estado */}
                    {guia.guia.estado_actual !== 'entrega' && (
                        <div className="cambiar-estado-section">
                            <h4>Cambiar Estado</h4>
                            <div className="cambiar-estado-form">
                                <div className="form-group">
                                    <label>Nuevo Estado</label>
                                    <select
                                        value={estadoSeleccionado}
                                        onChange={(e) => setEstadoSeleccionado(e.target.value)}
                                        disabled={cambiandoEstado}
                                    >
                                        <option value="">Selecciona un estado</option>
                                        {obtenerEstadosDisponibles().map(estado => (
                                            <option key={estado} value={estado}>
                                                {ESTADOS_NOMBRES[estado]}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {estadoSeleccionado === 'despacho' && guia && guia.guia && guia.guia.estado_actual === 'empaquetado' && (
                                    <div className="form-group">
                                        <label>
                                            Prendas a Despachar <span style={{color: 'red'}}>*</span>
                                            <span style={{fontSize: '0.875rem', color: '#666', marginLeft: '0.5rem'}}>
                                                (Total recepcionado: {guia.guia.total_prendas})
                                            </span>
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            max={guia.guia.total_prendas}
                                            value={prendasADespachar}
                                            onChange={(e) => setPrendasADespachar(e.target.value)}
                                            placeholder="Ingresa la cantidad de prendas a despachar"
                                            disabled={cambiandoEstado}
                                            required
                                        />
                                        <small style={{color: '#666', fontSize: '0.875rem'}}>
                                            Cantidad de prendas que se enviarán al cliente (máximo: {guia.guia.total_prendas})
                                        </small>
                                    </div>
                                )}
                                <div className="form-group">
                                    <label>Observación (opcional)</label>
                                    <textarea
                                        value={observacionEstado}
                                        onChange={(e) => setObservacionEstado(e.target.value)}
                                        placeholder="Agregar observación sobre el cambio de estado..."
                                        rows="3"
                                        disabled={cambiandoEstado}
                                    />
                                </div>
                                <button
                                    onClick={cambiarEstado}
                                    className="btn-primary"
                                    disabled={
                                        cambiandoEstado || 
                                        !estadoSeleccionado || 
                                        (estadoSeleccionado === 'despacho' && 
                                         guia && 
                                         guia.guia && 
                                         guia.guia.estado_actual === 'empaquetado' && 
                                         !prendasADespachar)
                                    }
                                >
                                    {cambiandoEstado ? 'Cambiando...' : 'Cambiar Estado'}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="guia-info-grid">
                        <div className="info-item">
                            <label>Hotel:</label>
                            <span>{guia.guia.hotel_nombre || 'N/A'} ({guia.guia.codigo_hotel || 'N/A'})</span>
                        </div>
                        <div className="info-item">
                            <label>Tipo de Servicio:</label>
                            <span>{guia.guia.tipo_servicio.toUpperCase()}</span>
                        </div>
                        <div className="info-item">
                            <label>Fecha Recepción:</label>
                            <span>{new Date(guia.guia.fecha_recepcion).toLocaleString('es-PE')}</span>
                        </div>
                        <div className="info-item">
                            <label>Fecha Entrega Prometida:</label>
                            <span>{new Date(guia.guia.fecha_entrega_prometida).toLocaleString('es-PE')}</span>
                        </div>
                        {guia.guia.fecha_entrega_real && (
                            <div className="info-item">
                                <label>Fecha Entrega Real:</label>
                                <span>{new Date(guia.guia.fecha_entrega_real).toLocaleString('es-PE')}</span>
                            </div>
                        )}
                        {guia.guia.estado_actual === 'entrega' && guia.guia.prendas_a_despachar !== null && guia.guia.prendas_a_despachar !== undefined ? (
                            <>
                                <div className="info-item">
                                    <label>Prendas Recepcionadas:</label>
                                    <span>{guia.guia.total_prendas || 0}</span>
                                </div>
                                <div className="info-item">
                                    <label>Prendas Entregadas:</label>
                                    <span style={{color: guia.guia.prendas_a_despachar < guia.guia.total_prendas ? '#d97706' : '#059669', fontWeight: '600'}}>
                                        {guia.guia.prendas_a_despachar || 0}
                                        {guia.guia.prendas_a_despachar < guia.guia.total_prendas && (
                                            <span style={{fontSize: '0.875rem', marginLeft: '0.5rem'}}>
                                                ({guia.guia.total_prendas - guia.guia.prendas_a_despachar} no entregadas)
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </>
                        ) : (
                            <div className="info-item">
                                <label>Total Prendas:</label>
                                <span>{guia.guia.total_prendas || 0}</span>
                            </div>
                        )}
                        <div className="info-item">
                            <label>Peso Total:</label>
                            <span>{guia.guia.peso_total_kg || 'N/A'} kg</span>
                        </div>
                        <div className="info-item">
                            <label>Complejidad:</label>
                            <span>{guia.guia.complejidad_estimada.toUpperCase()}</span>
                        </div>
                    </div>

                    {guia.cluster_asignado && (
                        <div className="cluster-info">
                            <h4>Cluster Asignado</h4>
                            <p><strong>{guia.cluster_asignado.nombre_cluster}</strong></p>
                            <p>{guia.cluster_asignado.descripcion || ''}</p>
                        </div>
                    )}

                    <div className="detalles-section">
                        <h4>Detalles de Prendas ({guia.detalles_prendas?.length || 0})</h4>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Tipo de Prenda</th>
                                    <th>Cantidad</th>
                                    <th>Estado</th>
                                    <th>Tiempo (min)</th>
                                    <th>Complejidad</th>
                                </tr>
                            </thead>
                            <tbody>
                                {guia.detalles_prendas?.map((d, i) => (
                                    <tr key={i}>
                                        <td>{d.tipo_prenda.replace(/_/g, ' ').toUpperCase()}</td>
                                        <td>{d.cantidad}</td>
                                        <td>
                                            <span className={`badge estado-${d.estado_prenda}`}>
                                                {d.estado_prenda}
                                            </span>
                                        </td>
                                        <td>{d.tiempo_procesamiento_min || 'N/A'}</td>
                                        <td>{d.complejidad_prenda || 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="eventos-section">
                        <h4>Historial de Trazabilidad ({guia.eventos_trazabilidad?.length || 0})</h4>
                        <div className="eventos-timeline">
                            {guia.eventos_trazabilidad?.map((e, i) => (
                                <div key={i} className="evento-item">
                                    <div className="evento-fecha">
                                        {new Date(e.fecha_evento).toLocaleString('es-PE')}
                                    </div>
                                    <div className="evento-cambio">
                                        {e.estado_anterior ? (
                                            <>
                                                <span className="estado-anterior">
                                                    {ESTADOS_NOMBRES[e.estado_anterior] || e.estado_anterior}
                                                </span>
                                                <span className="flecha"> → </span>
                                                <span className="estado-nuevo">
                                                    {ESTADOS_NOMBRES[e.estado_nuevo] || e.estado_nuevo}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="estado-nuevo">
                                                {ESTADOS_NOMBRES[e.estado_nuevo] || e.estado_nuevo}
                                            </span>
                                        )}
                                    </div>
                                    {e.observacion && <div className="evento-obs">{e.observacion}</div>}
                                    {e.usuario && <div className="evento-user">Usuario: {e.usuario}</div>}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ConsultarGuia;


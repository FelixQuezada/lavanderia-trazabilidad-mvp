import { useState, useEffect } from 'react';
import { api } from '../services/api';
import './RegistrarGuia.css';

const TIPOS_PRENDAS = [
    'sabana_sencilla', 'sabana_doble', 'funda_almohada',
    'toalla_banio', 'toalla_mano', 'toalla_rostro',
    'cubrecama', 'colcha', 'cortina',
    'uniforme_cocina', 'uniforme_recepcion', 'mantel', 'servilleta'
];

const RegistrarGuia = () => {
    const [formData, setFormData] = useState({
        hotel_id: '',
        numero_guia: '',
        fecha_recepcion: '',
        fecha_entrega_prometida: '',
        tipo_servicio: 'normal',
        peso_total_kg: '',
        complejidad_estimada: 'media',
        prioridad_cliente: 'media',
        observaciones: ''
    });

    const [prendas, setPrendas] = useState([
        { tipo_prenda: 'sabana_doble', cantidad: 1, estado_prenda: 'optimo', tiempo_procesamiento_min: '', complejidad_prenda: 'media' }
    ]);

    const [loading, setLoading] = useState(false);
    const [resultado, setResultado] = useState(null);
    const [hoteles, setHoteles] = useState([]);
    const [loadingHoteles, setLoadingHoteles] = useState(true);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const agregarPrenda = () => {
        setPrendas([...prendas, {
            tipo_prenda: 'sabana_doble',
            cantidad: 1,
            estado_prenda: 'optimo',
            tiempo_procesamiento_min: '',
            complejidad_prenda: 'media'
        }]);
    };

    const eliminarPrenda = (index) => {
        if (prendas.length > 1) {
            setPrendas(prendas.filter((_, i) => i !== index));
        }
    };

    const actualizarPrenda = (index, field, value) => {
        const nuevasPrendas = [...prendas];
        nuevasPrendas[index][field] = value;
        setPrendas(nuevasPrendas);
    };

    // Cargar hoteles al montar el componente
    useEffect(() => {
        const cargarHoteles = async () => {
            try {
                setLoadingHoteles(true);
                const response = await api.get('/hoteles');
                setHoteles(response.data.hoteles || []);
            } catch (error) {
                console.error('Error al cargar hoteles:', error);
                setHoteles([]);
            } finally {
                setLoadingHoteles(false);
            }
        };

        cargarHoteles();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setResultado(null);

        try {
            const data = {
                ...formData,
                peso_total_kg: formData.peso_total_kg ? parseFloat(formData.peso_total_kg) : null,
                detalles: prendas.map(p => ({
                    ...p,
                    cantidad: parseInt(p.cantidad),
                    tiempo_procesamiento_min: p.tiempo_procesamiento_min ? parseInt(p.tiempo_procesamiento_min) : null
                }))
            };

            const response = await api.post('/guias', data);
            setResultado({ success: true, data: response.data });

            // Reset form
            setFormData({
                hotel_id: '',
                numero_guia: '',
                fecha_recepcion: '',
                fecha_entrega_prometida: '',
                tipo_servicio: 'normal',
                peso_total_kg: '',
                complejidad_estimada: 'media',
                prioridad_cliente: 'media',
                observaciones: ''
            });
            setPrendas([{ tipo_prenda: 'sabana_doble', cantidad: 1, estado_prenda: 'optimo', tiempo_procesamiento_min: '', complejidad_prenda: 'media' }]);
        } catch (error) {
            setResultado({
                success: false,
                error: error.response?.data?.error || 'Error al registrar guía'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="registrar-guia">
            <h2>Registrar Nueva Guía</h2>

            <form onSubmit={handleSubmit} className="form-container">
                <div className="form-row">
                    <div className="form-group">
                        <label>Hotel</label>
                        {loadingHoteles ? (
                            <select disabled>
                                <option>Cargando hoteles...</option>
                            </select>
                        ) : hoteles.length === 0 ? (
                            <div>
                                <select disabled>
                                    <option>No hay hoteles disponibles</option>
                                </select>
                                <small style={{ color: '#ef4444', display: 'block', marginTop: '0.5rem' }}>
                                    No hay hoteles en la base de datos. Crea uno primero.
                                </small>
                            </div>
                        ) : (
                            <select
                                name="hotel_id"
                                value={formData.hotel_id}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Selecciona un hotel</option>
                                {hoteles.map((hotel) => (
                                    <option key={hotel.hotel_id} value={hotel.hotel_id}>
                                        {hotel.nombre} ({hotel.codigo_hotel}) - {hotel.categoria?.replace('_', ' ')}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                    <div className="form-group">
                        <label>Número de Guía</label>
                        <input
                            type="text"
                            name="numero_guia"
                            value={formData.numero_guia}
                            onChange={handleChange}
                            required
                            placeholder="GUI-2024-001"
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>Fecha Recepción</label>
                        <input
                            type="datetime-local"
                            name="fecha_recepcion"
                            value={formData.fecha_recepcion}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Fecha Entrega Prometida</label>
                        <input
                            type="datetime-local"
                            name="fecha_entrega_prometida"
                            value={formData.fecha_entrega_prometida}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>Tipo de Servicio</label>
                        <select name="tipo_servicio" value={formData.tipo_servicio} onChange={handleChange}>
                            <option value="normal">Normal</option>
                            <option value="express">Express</option>
                            <option value="urgente">Urgente</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Peso Total (kg)</label>
                        <input
                            type="number"
                            step="0.01"
                            name="peso_total_kg"
                            value={formData.peso_total_kg}
                            onChange={handleChange}
                            placeholder="12.5"
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>Complejidad</label>
                        <select name="complejidad_estimada" value={formData.complejidad_estimada} onChange={handleChange}>
                            <option value="baja">Baja</option>
                            <option value="media">Media</option>
                            <option value="alta">Alta</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Prioridad</label>
                        <select name="prioridad_cliente" value={formData.prioridad_cliente} onChange={handleChange}>
                            <option value="baja">Baja</option>
                            <option value="media">Media</option>
                            <option value="alta">Alta</option>
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label>Observaciones</label>
                    <textarea
                        name="observaciones"
                        value={formData.observaciones}
                        onChange={handleChange}
                        rows="3"
                        placeholder="Observaciones adicionales..."
                    />
                </div>

                <div className="prendas-section">
                    <h3>Detalles de Prendas</h3>
                    {prendas.map((prenda, index) => (
                        <div key={index} className="prenda-item">
                            <div className="prenda-header">
                                <h4>Prenda {index + 1}</h4>
                                <button type="button" onClick={() => eliminarPrenda(index)} className="btn-remove">
                                    ✕
                                </button>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Tipo de Prenda</label>
                                    <select
                                        value={prenda.tipo_prenda}
                                        onChange={(e) => actualizarPrenda(index, 'tipo_prenda', e.target.value)}
                                    >
                                        {TIPOS_PRENDAS.map(t => (
                                            <option key={t} value={t}>{t.replace(/_/g, ' ').toUpperCase()}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Cantidad</label>
                                    <input
                                        type="number"
                                        value={prenda.cantidad}
                                        onChange={(e) => actualizarPrenda(index, 'cantidad', e.target.value)}
                                        min="1"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Estado</label>
                                    <select
                                        value={prenda.estado_prenda}
                                        onChange={(e) => actualizarPrenda(index, 'estado_prenda', e.target.value)}
                                    >
                                        <option value="optimo">Óptimo</option>
                                        <option value="manchado">Manchado</option>
                                        <option value="danado">Dañado</option>
                                        <option value="perdido">Perdido</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Tiempo (min)</label>
                                    <input
                                        type="number"
                                        value={prenda.tiempo_procesamiento_min}
                                        onChange={(e) => actualizarPrenda(index, 'tiempo_procesamiento_min', e.target.value)}
                                        placeholder="30"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                    <button type="button" onClick={agregarPrenda} className="btn-secondary">
                        ➕ Agregar Prenda
                    </button>
                </div>

                <div className="form-actions">
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Registrando...' : 'Registrar Guía'}
                    </button>
                </div>
            </form>

            {resultado && (
                <div className={`resultado ${resultado.success ? 'success' : 'error'}`}>
                    {resultado.success ? (
                        <>
                            <h3>✓ Guía registrada exitosamente</h3>
                            <p><strong>Guía ID:</strong> {resultado.data.guia_id}</p>
                            <p><strong>Número:</strong> {resultado.data.guia?.numero_guia}</p>
                        </>
                    ) : (
                        <>
                            <h3>✗ Error</h3>
                            <p>{resultado.error}</p>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default RegistrarGuia;


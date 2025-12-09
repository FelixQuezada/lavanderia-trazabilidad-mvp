import { useState, useEffect } from 'react';
import { api } from '../services/api';
import './Dashboard.css';

const Dashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            setLoading(true);
            const response = await api.get('/dashboards/resumen');
            setData(response.data);
            setError('');
        } catch (err) {
            setError('Error al cargar el dashboard');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="loading">Cargando dashboard...</div>;
    }

    if (error) {
        return <div className="error">{error}</div>;
    }

    const metricas = data?.metricas_generales || {};
    const estados = data?.guias_por_estado || [];
    const hoteles = data?.guias_por_hotel || [];
    const prendas = data?.prendas_mas_procesadas || [];
    const clusters = data?.clusters_activos || [];

    return (
        <div className="dashboard">
            <h2>Dashboard de Métricas</h2>

            <div className="dashboard-grid">
                <div className="metric-card">
                    <h3>Métricas Generales</h3>
                    <div className="metric-content">
                        <div className="metric-item">
                            <span className="metric-label">Total Guías:</span>
                            <span className="metric-value">{metricas.total_guias || 0}</span>
                        </div>
                        <div className="metric-item">
                            <span className="metric-label">Total Prendas:</span>
                            <span className="metric-value">{metricas.total_prendas || 0}</span>
                        </div>
                        <div className="metric-item">
                            <span className="metric-label">Peso Total:</span>
                            <span className="metric-value">{metricas.peso_total_kg || 0} kg</span>
                        </div>
                        <div className="metric-item">
                            <span className="metric-label">Hoteles:</span>
                            <span className="metric-value">{metricas.total_hoteles || 0}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-card">
                    <h3>Guías por Estado</h3>
                    <div className="metric-content">
                        {estados.length > 0 ? (
                            estados.map((e) => (
                                <div key={e.estado_actual} className="metric-item">
                                    <span className="metric-label">{e.estado_actual}:</span>
                                    <span className="metric-value">{e.total}</span>
                                </div>
                            ))
                        ) : (
                            <p className="placeholder">No hay datos</p>
                        )}
                    </div>
                </div>

                <div className="metric-card">
                    <h3>Guías por Hotel</h3>
                    <div className="metric-content">
                        {hoteles.length > 0 ? (
                            hoteles.map((h) => (
                                <div key={h.codigo_hotel} className="metric-item">
                                    <span className="metric-label">{h.nombre || h.codigo_hotel}:</span>
                                    <span className="metric-value">{h.total_guias || 0}</span>
                                </div>
                            ))
                        ) : (
                            <p className="placeholder">No hay datos</p>
                        )}
                    </div>
                </div>

                <div className="metric-card">
                    <h3>Prendas Más Procesadas</h3>
                    <div className="metric-content">
                        {prendas.length > 0 ? (
                            prendas.map((p) => (
                                <div key={p.tipo_prenda} className="metric-item">
                                    <span className="metric-label">
                                        {p.tipo_prenda.replace(/_/g, ' ')}:
                                    </span>
                                    <span className="metric-value">{p.total_cantidad}</span>
                                </div>
                            ))
                        ) : (
                            <p className="placeholder">No hay datos</p>
                        )}
                    </div>
                </div>

                <div className="metric-card full-width">
                    <h3>Clusters Activos</h3>
                    <div className="clusters-grid">
                        {clusters.length > 0 ? (
                            clusters.map((c) => (
                                <div key={c.cluster_id} className="cluster-card">
                                    <h4>{c.nombre_cluster}</h4>
                                    <p>{c.descripcion || ''}</p>
                                    <p>
                                        <strong>Guías asignadas:</strong> {c.total_guias_asignadas || 0}
                                    </p>
                                </div>
                            ))
                        ) : (
                            <p className="placeholder">
                                No hay clusters generados. Ejecuta el script de clustering.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;


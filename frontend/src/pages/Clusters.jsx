import { useState, useEffect } from 'react';
import { api } from '../services/api';
import './Dashboard.css';

const Clusters = () => {
    const [clusters, setClusters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadClusters();
    }, []);

    const loadClusters = async () => {
        try {
            setLoading(true);
            const response = await api.get('/dashboards/resumen');
            setClusters(response.data.clusters_activos || []);
            setError('');
        } catch (err) {
            setError('Error al cargar clusters');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="loading">Cargando clusters...</div>;
    }

    if (error) {
        return <div className="error">{error}</div>;
    }

    return (
        <div className="dashboard">
            <h2>Análisis de Clusters</h2>

            <div className="info-box">
                <p>Los clusters se generan mediante el algoritmo K-means aplicado a las características de las guías.</p>
                <p>Ejecuta el script <code>clustering_kmeans.py</code> para generar nuevos clusters.</p>
            </div>

            {clusters.length === 0 ? (
                <div className="placeholder">
                    No hay clusters generados. Ejecuta el script de clustering para ver resultados.
                </div>
            ) : (
                <div className="clusters-grid">
                    {clusters.map((cluster) => (
                        <div key={cluster.cluster_id} className="cluster-card-detalle">
                            <h3>{cluster.nombre_cluster}</h3>
                            <p className="cluster-desc">{cluster.descripcion || 'Sin descripción'}</p>
                            <div className="cluster-stats">
                                <div className="stat-item">
                                    <span className="stat-label">Guías Asignadas:</span>
                                    <span className="stat-value">{cluster.total_guias_asignadas || 0}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Clusters;


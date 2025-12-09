// Configuración de API
// let API_BASE_URL = 'http://localhost:3000';
let API_BASE_URL = import.meta.env.VITE_API_URL;

// Tipos de prendas disponibles
const TIPOS_PRENDAS = [
    'sabana_sencilla',
    'sabana_doble',
    'funda_almohada',
    'toalla_banio',
    'toalla_mano',
    'toalla_rostro',
    'cubrecama',
    'colcha',
    'cortina',
    'uniforme_cocina',
    'uniforme_recepcion',
    'mantel',
    'servilleta'
];

// Estados de prendas
const ESTADOS_PRENDAS = ['optimo', 'manchado', 'danado', 'perdido'];
const COMPLEJIDADES = ['baja', 'media', 'alta'];

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    inicializarNavegacion();
    inicializarFormulario();
    establecerFechaActual();
});

// Navegación entre secciones
function inicializarNavegacion() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.content-section');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetSection = btn.getAttribute('data-section');

            // Actualizar botones activos
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Mostrar sección correspondiente
            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(targetSection).classList.add('active');

            // Cargar datos si es necesario
            if (targetSection === 'dashboard') {
                cargarDashboard();
            }
        });
    });
}

// Inicializar formulario de registro
function inicializarFormulario() {
    const form = document.getElementById('form-registrar-guia');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await registrarGuia();
    });

    // Agregar primera prenda por defecto
    agregarPrenda();
}

// Establecer fecha actual en los campos de fecha
function establecerFechaActual() {
    const now = new Date();
    const fechaRecepcion = document.getElementById('fecha-recepcion');
    const fechaEntrega = document.getElementById('fecha-entrega');

    if (fechaRecepcion && !fechaRecepcion.value) {
        fechaRecepcion.value = now.toISOString().slice(0, 16);
    }

    if (fechaEntrega && !fechaEntrega.value) {
        const fechaEntregaDate = new Date(now);
        fechaEntregaDate.setDate(fechaEntregaDate.getDate() + 2);
        fechaEntrega.value = fechaEntregaDate.toISOString().slice(0, 16);
    }
}

// Agregar campo de prenda al formulario
function agregarPrenda() {
    const container = document.getElementById('prendas-container');
    const prendaIndex = container.children.length;
    const prendaDiv = document.createElement('div');
    prendaDiv.className = 'prenda-item';
    prendaDiv.innerHTML = `
        <div class="prenda-header">
            <h4>Prenda ${prendaIndex + 1}</h4>
            <button type="button" class="btn-remove" onclick="eliminarPrenda(this)">✕</button>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Tipo de Prenda:</label>
                <select class="tipo-prenda" required>
                    ${TIPOS_PRENDAS.map(t => `<option value="${t}">${t.replace(/_/g, ' ').toUpperCase()}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Cantidad:</label>
                <input type="number" class="cantidad-prenda" value="1" min="1" required>
            </div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Estado:</label>
                <select class="estado-prenda">
                    ${ESTADOS_PRENDAS.map(e => `<option value="${e}">${e.charAt(0).toUpperCase() + e.slice(1)}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Tiempo Procesamiento (min):</label>
                <input type="number" class="tiempo-prenda" min="0" placeholder="30">
            </div>
        </div>
        <div class="form-group">
            <label>Complejidad:</label>
            <select class="complejidad-prenda">
                ${COMPLEJIDADES.map(c => `<option value="${c}" ${c === 'media' ? 'selected' : ''}>${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join('')}
            </select>
        </div>
    `;
    container.appendChild(prendaDiv);
}

// Eliminar prenda del formulario
function eliminarPrenda(btn) {
    const prendaItem = btn.closest('.prenda-item');
    const container = document.getElementById('prendas-container');
    if (container.children.length > 1) {
        prendaItem.remove();
    } else {
        alert('Debe haber al menos una prenda en la guía');
    }
}

// Registrar nueva guía
async function registrarGuia() {
    const apiUrl = document.getElementById('api-url-registrar').value || API_BASE_URL;
    const resultadoDiv = document.getElementById('registro-resultado');
    resultadoDiv.style.display = 'block';
    resultadoDiv.innerHTML = '<p class="loading">Registrando guía...</p>';

    try {
        // Recopilar datos del formulario
        const prendas = [];
        const prendasItems = document.querySelectorAll('.prenda-item');

        prendasItems.forEach(item => {
            prendas.push({
                tipo_prenda: item.querySelector('.tipo-prenda').value,
                cantidad: parseInt(item.querySelector('.cantidad-prenda').value),
                estado_prenda: item.querySelector('.estado-prenda').value,
                tiempo_procesamiento_min: item.querySelector('.tiempo-prenda').value
                    ? parseInt(item.querySelector('.tiempo-prenda').value)
                    : null,
                complejidad_prenda: item.querySelector('.complejidad-prenda').value
            });
        });

        // Convertir fechas al formato requerido
        const fechaRecepcion = new Date(document.getElementById('fecha-recepcion').value);
        const fechaEntrega = new Date(document.getElementById('fecha-entrega').value);

        const data = {
            hotel_id: document.getElementById('hotel-id').value,
            numero_guia: document.getElementById('numero-guia').value,
            fecha_recepcion: fechaRecepcion.toISOString().slice(0, 19).replace('T', ' '),
            fecha_entrega_prometida: fechaEntrega.toISOString().slice(0, 19).replace('T', ' '),
            tipo_servicio: document.getElementById('tipo-servicio').value,
            peso_total_kg: document.getElementById('peso-total').value
                ? parseFloat(document.getElementById('peso-total').value)
                : null,
            complejidad_estimada: document.getElementById('complejidad').value,
            prioridad_cliente: document.getElementById('prioridad').value,
            observaciones: document.getElementById('observaciones').value || null,
            detalles: prendas
        };

        const response = await fetch(`${apiUrl}/guias`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
            resultadoDiv.innerHTML = `
                <div class="success">
                    <h3>✓ Guía registrada exitosamente</h3>
                    <p><strong>Guía ID:</strong> ${result.guia_id || result.guia?.guia_id}</p>
                    <p><strong>Número de Guía:</strong> ${result.guia?.numero_guia || data.numero_guia}</p>
                    <p><strong>Hotel:</strong> ${result.guia?.hotel_nombre || 'N/A'}</p>
                    <p><strong>Total de Prendas:</strong> ${result.guia?.total_prendas || prendas.reduce((sum, p) => sum + p.cantidad, 0)}</p>
                </div>
            `;
            document.getElementById('form-registrar-guia').reset();
            agregarPrenda(); // Agregar una prenda por defecto
            establecerFechaActual();
        } else {
            resultadoDiv.innerHTML = `
                <div class="error">
                    <h3>✗ Error al registrar guía</h3>
                    <p>${result.error || result.mensaje || 'Error desconocido'}</p>
                    ${result.campos_requeridos ? `<p>Campos faltantes: ${result.campos_requeridos.join(', ')}</p>` : ''}
                </div>
            `;
        }
    } catch (error) {
        resultadoDiv.innerHTML = `
            <div class="error">
                <h3>✗ Error de conexión</h3>
                <p>${error.message}</p>
                <p>Verifica que la URL de la API sea correcta y que el servidor esté funcionando.</p>
            </div>
        `;
    }
}

// Buscar guía
async function buscarGuia() {
    const apiUrl = document.getElementById('api-url-consultar').value || API_BASE_URL;
    const guiaId = document.getElementById('buscar-guia').value.trim();
    const loadingDiv = document.getElementById('consulta-loading');
    const resultadoDiv = document.getElementById('consulta-resultado');

    if (!guiaId) {
        alert('Por favor ingresa un ID o número de guía');
        return;
    }

    loadingDiv.style.display = 'block';
    resultadoDiv.innerHTML = '';

    try {
        const response = await fetch(`${apiUrl}/guias/${guiaId}`);
        const data = await response.json();

        loadingDiv.style.display = 'none';

        if (response.ok) {
            mostrarDetalleGuia(data);
        } else {
            resultadoDiv.innerHTML = `
                <div class="error">
                    <h3>✗ Guía no encontrada</h3>
                    <p>${data.error || 'La guía solicitada no existe'}</p>
                </div>
            `;
        }
    } catch (error) {
        loadingDiv.style.display = 'none';
        resultadoDiv.innerHTML = `
            <div class="error">
                <h3>✗ Error de conexión</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Mostrar detalle de guía
function mostrarDetalleGuia(data) {
    const guia = data.guia;
    const detalles = data.detalles_prendas || [];
    const eventos = data.eventos_trazabilidad || [];
    const cluster = data.cluster_asignado;

    const resultadoDiv = document.getElementById('consulta-resultado');
    resultadoDiv.innerHTML = `
        <div class="guia-detalle">
            <div class="guia-header">
                <h3>Guía: ${guia.numero_guia}</h3>
                <span class="estado-badge estado-${guia.estado_actual}">${guia.estado_actual.toUpperCase()}</span>
            </div>

            <div class="guia-info-grid">
                <div class="info-item">
                    <label>Hotel:</label>
                    <span>${guia.hotel_nombre || 'N/A'} (${guia.codigo_hotel || 'N/A'})</span>
                </div>
                <div class="info-item">
                    <label>Tipo de Servicio:</label>
                    <span>${guia.tipo_servicio.toUpperCase()}</span>
                </div>
                <div class="info-item">
                    <label>Fecha Recepción:</label>
                    <span>${new Date(guia.fecha_recepcion).toLocaleString('es-PE')}</span>
                </div>
                <div class="info-item">
                    <label>Fecha Entrega Prometida:</label>
                    <span>${new Date(guia.fecha_entrega_prometida).toLocaleString('es-PE')}</span>
                </div>
                ${guia.fecha_entrega_real ? `
                <div class="info-item">
                    <label>Fecha Entrega Real:</label>
                    <span>${new Date(guia.fecha_entrega_real).toLocaleString('es-PE')}</span>
                </div>
                ` : ''}
                <div class="info-item">
                    <label>Total Prendas:</label>
                    <span>${guia.total_prendas || 0}</span>
                </div>
                <div class="info-item">
                    <label>Peso Total:</label>
                    <span>${guia.peso_total_kg || 'N/A'} kg</span>
                </div>
                <div class="info-item">
                    <label>Complejidad:</label>
                    <span>${guia.complejidad_estimada.toUpperCase()}</span>
                </div>
            </div>

            ${cluster ? `
            <div class="cluster-info">
                <h4>Cluster Asignado</h4>
                <p><strong>${cluster.nombre_cluster}</strong></p>
                <p>${cluster.descripcion || ''}</p>
            </div>
            ` : ''}

            <div class="detalles-section">
                <h4>Detalles de Prendas (${detalles.length})</h4>
                <table class="data-table">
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
                        ${detalles.map(d => `
                            <tr>
                                <td>${d.tipo_prenda.replace(/_/g, ' ').toUpperCase()}</td>
                                <td>${d.cantidad}</td>
                                <td><span class="badge estado-${d.estado_prenda}">${d.estado_prenda}</span></td>
                                <td>${d.tiempo_procesamiento_min || 'N/A'}</td>
                                <td>${d.complejidad_prenda || 'N/A'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <div class="eventos-section">
                <h4>Historial de Trazabilidad (${eventos.length})</h4>
                <div class="eventos-timeline">
                    ${eventos.map(e => `
                        <div class="evento-item">
                            <div class="evento-fecha">${new Date(e.fecha_evento).toLocaleString('es-PE')}</div>
                            <div class="evento-cambio">
                                ${e.estado_anterior ? `${e.estado_anterior} → ` : ''}${e.estado_nuevo}
                            </div>
                            ${e.observacion ? `<div class="evento-obs">${e.observacion}</div>` : ''}
                            ${e.usuario ? `<div class="evento-user">Usuario: ${e.usuario}</div>` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

// Cargar dashboard
async function cargarDashboard() {
    const apiUrl = document.getElementById('api-url').value || API_BASE_URL;
    const loadingDiv = document.getElementById('dashboard-loading');
    const contentDiv = document.getElementById('dashboard-content');

    loadingDiv.style.display = 'block';
    contentDiv.style.display = 'none';

    try {
        const response = await fetch(`${apiUrl}/dashboards/resumen`);
        const data = await response.json();

        loadingDiv.style.display = 'none';
        contentDiv.style.display = 'grid';

        if (response.ok) {
            mostrarDashboard(data);
        } else {
            contentDiv.innerHTML = `<div class="error">Error al cargar dashboard: ${data.error}</div>`;
        }
    } catch (error) {
        loadingDiv.style.display = 'none';
        contentDiv.innerHTML = `
            <div class="error">
                <h3>Error de conexión</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Mostrar datos del dashboard
function mostrarDashboard(data) {
    // Métricas generales
    const metricas = data.metricas_generales || {};
    document.getElementById('metricas-generales').innerHTML = `
        <div class="metric-item">
            <span class="metric-label">Total Guías:</span>
            <span class="metric-value">${metricas.total_guias || 0}</span>
        </div>
        <div class="metric-item">
            <span class="metric-label">Total Prendas:</span>
            <span class="metric-value">${metricas.total_prendas || 0}</span>
        </div>
        <div class="metric-item">
            <span class="metric-label">Peso Total:</span>
            <span class="metric-value">${metricas.peso_total_kg || 0} kg</span>
        </div>
        <div class="metric-item">
            <span class="metric-label">Hoteles:</span>
            <span class="metric-value">${metricas.total_hoteles || 0}</span>
        </div>
    `;

    // Guías por estado
    const estados = data.guias_por_estado || [];
    document.getElementById('guias-por-estado').innerHTML = estados.length > 0
        ? estados.map(e => `
            <div class="metric-item">
                <span class="metric-label">${e.estado_actual}:</span>
                <span class="metric-value">${e.total}</span>
            </div>
        `).join('')
        : '<p class="placeholder">No hay datos</p>';

    // Guías por hotel
    const hoteles = data.guias_por_hotel || [];
    document.getElementById('guias-por-hotel').innerHTML = hoteles.length > 0
        ? hoteles.map(h => `
            <div class="metric-item">
                <span class="metric-label">${h.nombre || h.codigo_hotel}:</span>
                <span class="metric-value">${h.total_guias || 0}</span>
            </div>
        `).join('')
        : '<p class="placeholder">No hay datos</p>';

    // Prendas más procesadas
    const prendas = data.prendas_mas_procesadas || [];
    document.getElementById('prendas-procesadas').innerHTML = prendas.length > 0
        ? prendas.map(p => `
            <div class="metric-item">
                <span class="metric-label">${p.tipo_prenda.replace(/_/g, ' ')}:</span>
                <span class="metric-value">${p.total_cantidad}</span>
            </div>
        `).join('')
        : '<p class="placeholder">No hay datos</p>';

    // Clusters activos
    const clusters = data.clusters_activos || [];
    document.getElementById('clusters-activos').innerHTML = clusters.length > 0
        ? clusters.map(c => `
            <div class="cluster-card">
                <h4>${c.nombre_cluster}</h4>
                <p>${c.descripcion || ''}</p>
                <p><strong>Guías asignadas:</strong> ${c.total_guias_asignadas || 0}</p>
            </div>
        `).join('')
        : '<p class="placeholder">No hay clusters generados. Ejecuta el script de clustering.</p>';
}

// Cargar clusters
async function cargarClusters() {
    const apiUrl = document.getElementById('api-url-clusters').value || API_BASE_URL;
    const loadingDiv = document.getElementById('clusters-loading');
    const contentDiv = document.getElementById('clusters-content');

    loadingDiv.style.display = 'block';
    contentDiv.innerHTML = '';

    try {
        const response = await fetch(`${apiUrl}/dashboards/resumen`);
        const data = await response.json();

        loadingDiv.style.display = 'none';

        if (response.ok && data.clusters_activos) {
            mostrarClusters(data.clusters_activos);
        } else {
            contentDiv.innerHTML = '<div class="error">No se pudieron cargar los clusters</div>';
        }
    } catch (error) {
        loadingDiv.style.display = 'none';
        contentDiv.innerHTML = `<div class="error">Error: ${error.message}</div>`;
    }
}

// Mostrar clusters
function mostrarClusters(clusters) {
    const contentDiv = document.getElementById('clusters-content');

    if (clusters.length === 0) {
        contentDiv.innerHTML = '<p class="placeholder">No hay clusters generados. Ejecuta el script clustering_kmeans.py</p>';
        return;
    }

    contentDiv.innerHTML = clusters.map(c => `
        <div class="cluster-card-detalle">
            <h3>${c.nombre_cluster}</h3>
            <p class="cluster-desc">${c.descripcion || 'Sin descripción'}</p>
            <div class="cluster-stats">
                <div class="stat-item">
                    <span class="stat-label">Guías Asignadas:</span>
                    <span class="stat-value">${c.total_guias_asignadas || 0}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Permitir buscar con Enter
document.addEventListener('DOMContentLoaded', () => {
    const buscarInput = document.getElementById('buscar-guia');
    if (buscarInput) {
        buscarInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                buscarGuia();
            }
        });
    }
});


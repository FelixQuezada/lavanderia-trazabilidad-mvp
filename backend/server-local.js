/**
 * Servidor Express Local para Desarrollo
 * Permite probar las funciones Lambda localmente sin desplegar en AWS
 */

// Cargar variables de entorno
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { handler: registrarGuia } = require('./lambda_functions/registrar_guia');
const { handler: obtenerGuia } = require('./lambda_functions/obtener_guia');
const { handler: actualizarEstado } = require('./lambda_functions/actualizar_estado');
const { handler: dashboardResumen } = require('./lambda_functions/dashboard_resumen');
const { handler: auth } = require('./lambda_functions/auth');
const { handler: obtenerHoteles } = require('./lambda_functions/obtener_hoteles');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Middleware para convertir Express req a formato Lambda
const lambdaWrapper = (lambdaHandler, route = null) => {
    return async (req, res) => {
        try {
            // Determinar la ruta para auth
            let pathParams = { ...req.params };
            if (req.path.includes('/auth/')) {
                const route = req.path.split('/auth/')[1];
                pathParams.route = route;
            }

            const event = {
                httpMethod: req.method,
                path: req.path,
                pathParameters: pathParams,
                body: typeof req.body === 'object' ? JSON.stringify(req.body) : req.body,
                headers: req.headers,
                route: pathParams.route
            };

            // Log para depuración (solo en desarrollo)
            if (process.env.NODE_ENV !== 'production' && req.path.includes('/estado')) {
                console.log('📡 PUT /guias/:id/estado - Request:', {
                    method: req.method,
                    path: req.path,
                    params: req.params,
                    body: req.body
                });
            }

            const result = await lambdaHandler(event);

            // Parsear body si es string
            let body = result.body;
            if (typeof body === 'string') {
                try {
                    body = JSON.parse(body);
                } catch (e) {
                    // Si no es JSON, dejarlo como string
                }
            }

            res.status(result.statusCode || 200)
                .set(result.headers || {})
                .json(body);

        } catch (error) {
            console.error('Error en lambdaWrapper:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                mensaje: error.message
            });
        }
    };
};

// Rutas de autenticación
app.post('/auth/login', lambdaWrapper(auth));
app.post('/auth/register', lambdaWrapper(auth));
app.post('/auth/verify', lambdaWrapper(auth));

// Rutas de hoteles
app.get('/hoteles', lambdaWrapper(obtenerHoteles));

// Rutas de guías
app.post('/guias', lambdaWrapper(registrarGuia));
app.get('/guias/:id', lambdaWrapper(obtenerGuia));
app.put('/guias/:id/estado', lambdaWrapper(actualizarEstado));

// Rutas de dashboard
app.get('/dashboards/resumen', lambdaWrapper(dashboardResumen));

// Ruta de salud
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Servidor backend funcionando' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 SERVIDOR BACKEND LOCAL');
    console.log('='.repeat(60));
    console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📡 Endpoints disponibles:`);
    console.log(`   POST   http://localhost:${PORT}/auth/login`);
    console.log(`   POST   http://localhost:${PORT}/auth/register`);
    console.log(`   POST   http://localhost:${PORT}/auth/verify`);
    console.log(`   GET    http://localhost:${PORT}/hoteles`);
    console.log(`   POST   http://localhost:${PORT}/guias`);
    console.log(`   GET    http://localhost:${PORT}/guias/:id`);
    console.log(`   PUT    http://localhost:${PORT}/guias/:id/estado`);
    console.log(`   GET    http://localhost:${PORT}/dashboards/resumen`);
    console.log(`   GET    http://localhost:${PORT}/health`);
    console.log('='.repeat(60));
    console.log('💡 Asegúrate de tener MySQL corriendo y las variables de entorno configuradas');
    console.log('='.repeat(60));
});


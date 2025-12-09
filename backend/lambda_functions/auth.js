/**
 * Lambda Function: Autenticación JWT
 * Endpoints: POST /auth/login, POST /auth/register
 * Descripción: Maneja autenticación con JWT (alternativa gratuita a Cognito)
 */

const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Configuración de base de datos desde variables de entorno
const DB_CONFIG = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sistema_trazabilidad_lavanderia',
    port: parseInt(process.env.DB_PORT || '3306')
};

// Secret para JWT (en producción, usar variable de entorno)
const JWT_SECRET = process.env.JWT_SECRET || 'tu-secret-super-seguro-cambiar-en-produccion';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

exports.handler = async (event) => {
    let connection;

    try {
        // Parsear el body
        let body;
        if (typeof event.body === 'string') {
            body = JSON.parse(event.body);
        } else {
            body = event.body || {};
        }

        const route = event.pathParameters?.route || event.route;

        // Conectar a la base de datos
        connection = await mysql.createConnection(DB_CONFIG);

        // Verificar que la tabla de usuarios existe, si no, crearla
        await ensureUsersTable(connection);

        if (route === 'login' || event.httpMethod === 'POST' && event.path?.includes('login')) {
            return await handleLogin(connection, body);
        } else if (route === 'register' || event.httpMethod === 'POST' && event.path?.includes('register')) {
            return await handleRegister(connection, body);
        } else if (route === 'verify' || event.httpMethod === 'POST' && event.path?.includes('verify')) {
            return await handleVerify(body);
        } else {
            return {
                statusCode: 404,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    error: 'Ruta no encontrada'
                })
            };
        }

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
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

async function ensureUsersTable(connection) {
    try {
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS usuarios (
                usuario_id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                nombre_completo VARCHAR(150),
                rol ENUM('admin', 'operario', 'supervisor') DEFAULT 'operario',
                activo BOOLEAN DEFAULT TRUE,
                fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                ultimo_acceso TIMESTAMP,
                INDEX idx_username (username),
                INDEX idx_email (email)
            )
        `);
    } catch (error) {
        // La tabla ya existe o hay un error, continuar
        console.log('Tabla usuarios:', error.message);
    }
}

async function handleLogin(connection, body) {
    const { username, password } = body;

    if (!username || !password) {
        return {
            statusCode: 400,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Username y password son requeridos'
            })
        };
    }

    // Buscar usuario
    const [users] = await connection.execute(
        'SELECT * FROM usuarios WHERE username = ? AND activo = TRUE',
        [username]
    );

    if (users.length === 0) {
        return {
            statusCode: 401,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Credenciales inválidas'
            })
        };
    }

    const user = users[0];

    // Verificar password
    const passwordValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordValid) {
        return {
            statusCode: 401,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Credenciales inválidas'
            })
        };
    }

    // Actualizar último acceso
    await connection.execute(
        'UPDATE usuarios SET ultimo_acceso = NOW() WHERE usuario_id = ?',
        [user.usuario_id]
    );

    // Generar JWT
    const token = jwt.sign(
        {
            usuario_id: user.usuario_id,
            username: user.username,
            email: user.email,
            rol: user.rol
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );

    return {
        statusCode: 200,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
            mensaje: 'Login exitoso',
            token: token,
            usuario: {
                usuario_id: user.usuario_id,
                username: user.username,
                email: user.email,
                nombre_completo: user.nombre_completo,
                rol: user.rol
            }
        })
    };
}

async function handleRegister(connection, body) {
    const { username, email, password, nombre_completo, rol } = body;

    if (!username || !email || !password) {
        return {
            statusCode: 400,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Username, email y password son requeridos'
            })
        };
    }

    // Verificar si el usuario ya existe
    const [existingUsers] = await connection.execute(
        'SELECT usuario_id FROM usuarios WHERE username = ? OR email = ?',
        [username, email]
    );

    if (existingUsers.length > 0) {
        return {
            statusCode: 409,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'El username o email ya está en uso'
            })
        };
    }

    // Hash de password
    const passwordHash = await bcrypt.hash(password, 10);

    // Insertar usuario
    const [result] = await connection.execute(
        `INSERT INTO usuarios (username, email, password_hash, nombre_completo, rol)
         VALUES (?, ?, ?, ?, ?)`,
        [username, email, passwordHash, nombre_completo || null, rol || 'operario']
    );

    // Obtener usuario creado
    const [newUsers] = await connection.execute(
        'SELECT usuario_id, username, email, nombre_completo, rol FROM usuarios WHERE username = ?',
        [username]
    );

    return {
        statusCode: 201,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
            mensaje: 'Usuario registrado exitosamente',
            usuario: newUsers[0]
        })
    };
}

function handleVerify(body) {
    const { token } = body;

    if (!token) {
        return {
            statusCode: 400,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Token es requerido'
            })
        };
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                valido: true,
                usuario: decoded
            })
        };
    } catch (error) {
        return {
            statusCode: 401,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                valido: false,
                error: 'Token inválido o expirado'
            })
        };
    }
}

// Middleware para verificar JWT (para usar en otras funciones Lambda)
exports.verifyToken = (event) => {
    try {
        const authHeader = event.headers?.Authorization || event.headers?.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return { valid: false, error: 'Token no proporcionado' };
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, JWT_SECRET);

        return { valid: true, usuario: decoded };
    } catch (error) {
        return { valid: false, error: 'Token inválido' };
    }
};


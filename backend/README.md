# Backend - Sistema de Trazabilidad Lavandería

## 📋 Descripción

Backend implementado en **Node.js** para funciones Lambda de AWS. Incluye autenticación JWT como alternativa gratuita a AWS Cognito.

## 🏗️ Estructura

```
backend/
├── lambda_functions/
│   ├── registrar_guia.js      # POST /guias
│   ├── obtener_guia.js       # GET /guias/{id}
│   ├── dashboard_resumen.js  # GET /dashboards/resumen
│   └── auth.js               # POST /auth/login, /auth/register
├── package.json
└── README.md
```

## 🚀 Instalación

```bash
cd backend
npm install
```

## 📦 Dependencias

- **mysql2**: Cliente MySQL para Node.js
- **jsonwebtoken**: Generación y verificación de tokens JWT
- **bcryptjs**: Hash de contraseñas

## 🔐 Autenticación JWT

### ¿Por qué JWT en lugar de Cognito?

**AWS Cognito Free Tier:**
- 50,000 MAUs (Monthly Active Users) gratis
- Después: $0.0055 por MAU adicional
- Para MVP/demo puede ser suficiente, pero JWT es **100% gratuito**

**Ventajas de JWT:**
- ✅ **Completamente gratuito** (sin límites)
- ✅ Control total sobre la autenticación
- ✅ Más simple para MVP
- ✅ No depende de servicios externos
- ✅ Funciona perfectamente con Lambda

**Desventajas:**
- ⚠️ Debes manejar refresh tokens manualmente
- ⚠️ No tiene UI de login predefinida
- ⚠️ En producción, considera Cognito para escalabilidad

### Endpoints de Autenticación

#### POST /auth/register
Registra un nuevo usuario.

**Request:**
```json
{
  "username": "operario01",
  "email": "operario@lavanderia.com",
  "password": "password123",
  "nombre_completo": "Juan Pérez",
  "rol": "operario"
}
```

**Response:**
```json
{
  "mensaje": "Usuario registrado exitosamente",
  "usuario": {
    "usuario_id": "uuid",
    "username": "operario01",
    "email": "operario@lavanderia.com",
    "rol": "operario"
  }
}
```

#### POST /auth/login
Inicia sesión y obtiene token JWT.

**Request:**
```json
{
  "username": "operario01",
  "password": "password123"
}
```

**Response:**
```json
{
  "mensaje": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "usuario_id": "uuid",
    "username": "operario01",
    "email": "operario@lavanderia.com",
    "rol": "operario"
  }
}
```

#### POST /auth/verify
Verifica si un token es válido.

**Request:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## 🔒 Proteger Endpoints

Para proteger otros endpoints, usa el middleware `verifyToken`:

```javascript
const { verifyToken } = require('./auth');

exports.handler = async (event) => {
    // Verificar token
    const auth = verifyToken(event);
    if (!auth.valid) {
        return {
            statusCode: 401,
            body: JSON.stringify({ error: auth.error })
        };
    }
    
    // Usar auth.usuario para obtener datos del usuario autenticado
    const usuarioId = auth.usuario.usuario_id;
    // ... resto del código
};
```

## 📝 Variables de Entorno

Configura estas variables en Lambda:

```
DB_HOST=tu-rds-endpoint
DB_USER=admin
DB_PASSWORD=tu-password
DB_NAME=sistema_trazabilidad_lavanderia
DB_PORT=3306
JWT_SECRET=tu-secret-super-seguro
JWT_EXPIRES_IN=24h
```

## 🗄️ Tabla de Usuarios

La función `auth.js` crea automáticamente la tabla `usuarios` si no existe:

```sql
CREATE TABLE usuarios (
    usuario_id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(150),
    rol ENUM('admin', 'operario', 'supervisor') DEFAULT 'operario',
    activo BOOLEAN DEFAULT TRUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso TIMESTAMP
);
```

## 📦 Empaquetado para Lambda

Para desplegar en Lambda, crea un ZIP con las dependencias:

```bash
# Instalar dependencias
npm install --production

# Crear ZIP (en Linux/Mac)
zip -r function.zip . -x "*.git*" "*.md" "test/*"

# O usar un script de empaquetado
```

## 🔧 Desarrollo Local

Para probar localmente, puedes usar:

```javascript
// test-local.js
const handler = require('./lambda_functions/registrar_guia').handler;

const event = {
    body: JSON.stringify({
        hotel_id: "uuid",
        numero_guia: "GUI-2024-001",
        // ... más datos
    })
};

handler(event).then(console.log);
```

## 📚 Recursos

- [AWS Lambda Node.js](https://docs.aws.amazon.com/lambda/latest/dg/lambda-nodejs.html)
- [JWT.io](https://jwt.io/)
- [mysql2 Documentation](https://github.com/sidorares/node-mysql2)


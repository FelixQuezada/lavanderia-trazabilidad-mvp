# 🚀 Guía de Instalación - Sistema de Trazabilidad Lavandería

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- ✅ **Node.js** (versión 18 o superior) - [Descargar](https://nodejs.org/)
- ✅ **MySQL** (versión 8.0 o superior) - [Descargar](https://dev.mysql.com/downloads/)
- ✅ **npm** (viene con Node.js)
- ✅ **Git** (opcional, para clonar repositorios)

Verifica las instalaciones:
```bash
node --version
npm --version
mysql --version
```

---

## 📝 Paso 1: Configurar Base de Datos MySQL

### 1.1 Iniciar MySQL

**Windows:**
```bash
# Iniciar servicio MySQL desde Servicios de Windows
# O desde línea de comandos:
net start MySQL80
```

**Linux/Mac:**
```bash
sudo systemctl start mysql
# O
sudo service mysql start
```

### 1.2 Conectarse a MySQL

```bash
mysql -u root -p
```

Ingresa tu contraseña de MySQL cuando se solicite.

### 1.3 Crear la Base de Datos

Ejecuta el script SQL principal:

```bash
# Desde la terminal (fuera de MySQL)
mysql -u root -p < BD/lavanderia.sql
```

O dentro de MySQL:

```sql
-- Conectarse a MySQL primero
mysql -u root -p

-- Luego ejecutar:
source BD/lavanderia.sql;
```

### 1.4 Crear Tabla de Usuarios (para autenticación)

```bash
mysql -u root -p < BD/usuarios.sql
```

O dentro de MySQL:

```sql
source BD/usuarios.sql;
```

### 1.5 Verificar que las tablas se crearon

```sql
USE sistema_trazabilidad_lavanderia;
SHOW TABLES;
```

Deberías ver:
- `hoteles`
- `guias_maestras`
- `guia_detalles`
- `eventos_trazabilidad`
- `clusters_resultados`
- `guias_clusters`
- `usuarios`

### 1.6 Crear un usuario de prueba (opcional)

```sql
USE sistema_trazabilidad_lavanderia;

-- Nota: El password_hash debe generarse con bcryptjs
-- Por ahora, puedes usar este script Node.js para generar el hash:

-- Crear archivo temporal: generate-password.js
-- Ejecutar: node generate-password.js
-- Copiar el hash generado y usarlo en el INSERT
```

**Script para generar password hash:**

Crea un archivo `generate-password.js`:

```javascript
const bcrypt = require('bcryptjs');

async function generateHash() {
    const password = 'admin123'; // Cambia esta contraseña
    const hash = await bcrypt.hash(password, 10);
    console.log('Password:', password);
    console.log('Hash:', hash);
    console.log('\nINSERT INTO usuarios (username, email, password_hash, nombre_completo, rol)');
    console.log(`VALUES ('admin', 'admin@lavanderia.com', '${hash}', 'Administrador', 'admin');`);
}

generateHash();
```

Ejecuta:
```bash
cd backend
npm install bcryptjs
node ../generate-password.js
```

Luego ejecuta el INSERT en MySQL con el hash generado.

---

## 📝 Paso 2: Configurar Backend (Node.js)

### 2.1 Navegar a la carpeta backend

```bash
cd backend
```

### 2.2 Instalar dependencias

```bash
npm install
```

Esto instalará:
- `mysql2` - Cliente MySQL
- `jsonwebtoken` - JWT tokens
- `bcryptjs` - Hash de passwords

### 2.3 Verificar instalación

```bash
npm list
```

Deberías ver las dependencias instaladas.

### 2.4 Configurar variables de entorno (opcional para desarrollo local)

Crea un archivo `.env` en la carpeta `backend/`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=sistema_trazabilidad_lavanderia
DB_PORT=3306
JWT_SECRET=tu-secret-super-seguro-cambiar-en-produccion
JWT_EXPIRES_IN=24h
```

**Nota:** Para Lambda en AWS, estas variables se configuran en la consola de AWS.

### 2.5 Probar conexión a la base de datos (opcional)

Puedes crear un script de prueba `test-db.js`:

```javascript
const mysql = require('mysql2/promise');

async function testConnection() {
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'tu_password',
            database: 'sistema_trazabilidad_lavanderia'
        });
        
        console.log('✅ Conexión exitosa a MySQL');
        await connection.end();
    } catch (error) {
        console.error('❌ Error de conexión:', error.message);
    }
}

testConnection();
```

Ejecuta:
```bash
node test-db.js
```

---

## 📝 Paso 3: Configurar Frontend (React)

### 3.1 Navegar a la carpeta frontend

```bash
cd ../frontend
```

### 3.2 Instalar dependencias

```bash
npm install
```

Esto instalará:
- `react` - Framework React
- `react-dom` - React DOM
- `react-router-dom` - Routing
- `axios` - Cliente HTTP
- `vite` - Bundler y dev server

### 3.3 Configurar variables de entorno

Crea un archivo `.env` en la carpeta `frontend/`:

```env
VITE_API_URL=http://localhost:3000
```

**Nota:** Si vas a usar las funciones Lambda directamente, cambia la URL a tu endpoint de API Gateway.

### 3.4 Verificar instalación

```bash
npm list
```

---

## 📝 Paso 4: Ejecutar el Proyecto

### 4.1 Opción A: Desarrollo Local (Recomendado para pruebas)

#### Terminal 1 - Backend (si tienes servidor local)

Si quieres probar localmente sin Lambda, puedes crear un servidor Express simple:

Crea `backend/server-local.js`:

```javascript
const express = require('express');
const cors = require('cors');
const { handler: registrarGuia } = require('./lambda_functions/registrar_guia');
const { handler: obtenerGuia } = require('./lambda_functions/obtener_guia');
const { handler: dashboardResumen } = require('./lambda_functions/dashboard_resumen');
const { handler: auth } = require('./lambda_functions/auth');

const app = express();
app.use(cors());
app.use(express.json());

// Middleware para convertir Express req a formato Lambda
const lambdaWrapper = (lambdaHandler) => {
    return async (req, res) => {
        const event = {
            httpMethod: req.method,
            path: req.path,
            pathParameters: req.params,
            body: JSON.stringify(req.body),
            headers: req.headers
        };
        
        const result = await lambdaHandler(event);
        res.status(result.statusCode).json(JSON.parse(result.body));
    };
};

app.post('/auth/login', lambdaWrapper(auth));
app.post('/auth/register', lambdaWrapper(auth));
app.post('/auth/verify', lambdaWrapper(auth));
app.post('/guias', lambdaWrapper(registrarGuia));
app.get('/guias/:id', lambdaWrapper(obtenerGuia));
app.get('/dashboards/resumen', lambdaWrapper(dashboardResumen));

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});
```

Instala Express y CORS:
```bash
cd backend
npm install express cors
```

Ejecuta el servidor:
```bash
node server-local.js
```

#### Terminal 2 - Frontend

```bash
cd frontend
npm run dev
```

El frontend se abrirá automáticamente en `http://localhost:5173`

### 4.2 Opción B: Solo Frontend (conectado a Lambda en AWS)

Si ya tienes las funciones Lambda desplegadas en AWS:

1. Actualiza `.env` en frontend:
```env
VITE_API_URL=https://tu-api-gateway-url.execute-api.us-east-1.amazonaws.com/prod
```

2. Ejecuta solo el frontend:
```bash
cd frontend
npm run dev
```

---

## 📝 Paso 5: Probar el Sistema

### 5.1 Acceder al Frontend

Abre tu navegador en: `http://localhost:5173`

### 5.2 Registrar un Usuario

1. Haz clic en "Regístrate aquí"
2. Completa el formulario:
   - Usuario: `operario01`
   - Email: `operario@lavanderia.com`
   - Contraseña: `password123`
   - Nombre: `Juan Pérez`
   - Rol: `operario`

3. Haz clic en "Registrar"

### 5.3 Iniciar Sesión

1. Usa las credenciales que acabas de crear
2. Usuario: `operario01`
3. Contraseña: `password123`
4. Haz clic en "Iniciar Sesión"

### 5.4 Probar Funcionalidades

1. **Dashboard**: Ver métricas generales
2. **Registrar Guía**: Crear una nueva guía
   - Necesitas un `hotel_id` válido (consulta la tabla `hoteles` en MySQL)
3. **Consultar Guía**: Buscar una guía por ID o número
4. **Clusters**: Ver clusters generados (si ejecutaste el script de clustering)

---

## 📝 Paso 6: Ejecutar Script de Clustering (Opcional)

### 6.1 Instalar dependencias Python

```bash
pip install pymysql pandas scikit-learn numpy
```

O desde el archivo requirements:
```bash
pip install -r backend/requirements.txt
```

### 6.2 Configurar variables de entorno

```bash
export DB_HOST=localhost
export DB_USER=root
export DB_PASSWORD=tu_password
export DB_NAME=sistema_trazabilidad_lavanderia
export DB_PORT=3306
```

**Windows PowerShell:**
```powershell
$env:DB_HOST="localhost"
$env:DB_USER="root"
$env:DB_PASSWORD="tu_password"
$env:DB_NAME="sistema_trazabilidad_lavanderia"
$env:DB_PORT="3306"
```

**Windows CMD:**
```cmd
set DB_HOST=localhost
set DB_USER=root
set DB_PASSWORD=tu_password
set DB_NAME=sistema_trazabilidad_lavanderia
set DB_PORT=3306
```

### 6.3 Ejecutar el script

```bash
python scripts/clustering_kmeans.py
```

---

## 🔧 Troubleshooting

### Error: "Cannot find module 'mysql2'"

```bash
cd backend
npm install
```

### Error: "Cannot find module 'react'"

```bash
cd frontend
npm install
```

### Error de conexión a MySQL

1. Verifica que MySQL esté corriendo:
   ```bash
   # Windows
   net start MySQL80
   
   # Linux/Mac
   sudo systemctl status mysql
   ```

2. Verifica las credenciales en `.env` o variables de entorno

3. Verifica que la base de datos exista:
   ```sql
   SHOW DATABASES;
   USE sistema_trazabilidad_lavanderia;
   ```

### Error de CORS en el navegador

Asegúrate de que:
1. El backend tenga CORS habilitado
2. La URL en `.env` del frontend sea correcta
3. Ambos servidores estén corriendo

### Error: "Token inválido"

1. Verifica que `JWT_SECRET` esté configurado
2. Intenta cerrar sesión y volver a iniciar sesión
3. Verifica que el token no haya expirado

---

## 📊 Resumen de Comandos

### Setup Inicial (una sola vez)

```bash
# 1. Base de datos
mysql -u root -p < BD/lavanderia.sql
mysql -u root -p < BD/usuarios.sql

# 2. Backend
cd backend
npm install

# 3. Frontend
cd ../frontend
npm install
```

### Ejecución Diaria

```bash
# Terminal 1 - Backend (si usas servidor local)
cd backend
node server-local.js

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### URLs

- **Frontend**: http://localhost:5173
- **Backend Local**: http://localhost:3000
- **API Endpoints**:
  - POST http://localhost:3000/auth/login
  - POST http://localhost:3000/auth/register
  - POST http://localhost:3000/guias
  - GET http://localhost:3000/guias/{id}
  - GET http://localhost:3000/dashboards/resumen

---

## ✅ Checklist de Instalación

- [ ] MySQL instalado y corriendo
- [ ] Base de datos creada (`sistema_trazabilidad_lavanderia`)
- [ ] Tablas creadas (7 tablas)
- [ ] Backend: `npm install` ejecutado
- [ ] Frontend: `npm install` ejecutado
- [ ] Variables de entorno configuradas
- [ ] Servidor backend corriendo (si aplica)
- [ ] Frontend corriendo (`npm run dev`)
- [ ] Usuario de prueba creado
- [ ] Login exitoso
- [ ] Dashboard cargando datos

---

## 🎉 ¡Listo!

Si completaste todos los pasos, tu sistema debería estar funcionando. 

Para más información:
- Backend: Ver `backend/README.md`
- Frontend: Ver `frontend/README.md`
- Despliegue AWS: Ver `GUIA_DESPLIEGUE_AWS.md`


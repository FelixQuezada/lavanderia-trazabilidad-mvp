# ⚡ Comandos Rápidos - Sistema de Trazabilidad Lavandería

## 🚀 Setup Inicial (Primera Vez)

```bash
# 1. Crear base de datos
mysql -u root -p < BD/lavanderia.sql
mysql -u root -p < BD/usuarios.sql

# 2. Instalar dependencias backend
cd backend
npm install

# 3. Instalar dependencias frontend
cd ../frontend
npm install
```

## ▶️ Ejecutar Proyecto

### Opción 1: Desarrollo Local Completo

**Terminal 1 - Backend:**
```bash
cd backend
npm install express cors  # Solo primera vez
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Opción 2: Solo Frontend (conectado a AWS Lambda)

```bash
cd frontend
npm run dev
```

## 🔧 Comandos Útiles

### Verificar MySQL
```bash
mysql -u root -p
USE sistema_trazabilidad_lavanderia;
SHOW TABLES;
```

### Generar Hash de Password
```bash
cd backend
node -e "const bcrypt=require('bcryptjs');bcrypt.hash('admin123',10).then(h=>console.log(h))"
```

### Probar Conexión a BD
```bash
cd backend
node -e "const mysql=require('mysql2/promise');mysql.createConnection({host:'localhost',user:'root',password:'tu_pass',database:'sistema_trazabilidad_lavanderia'}).then(c=>{console.log('✅ Conectado');c.end()}).catch(e=>console.log('❌ Error:',e.message))"
```

### Ejecutar Clustering
```bash
# Configurar variables de entorno primero
export DB_HOST=localhost
export DB_USER=root
export DB_PASSWORD=tu_password
export DB_NAME=sistema_trazabilidad_lavanderia
export DB_PORT=3306

# Ejecutar
python scripts/clustering_kmeans.py
```

## 📍 URLs

- **Frontend**: http://localhost:5173
- **Backend Local**: http://localhost:3000
- **Health Check**: http://localhost:3000/health

## 🐛 Solución Rápida de Problemas

### Error: Module not found
```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### Error: MySQL connection
```bash
# Verificar que MySQL esté corriendo
# Windows:
net start MySQL80

# Linux/Mac:
sudo systemctl start mysql
```

### Error: Port already in use
```bash
# Cambiar puerto en server-local.js o vite.config.js
# O matar el proceso que usa el puerto
```

## 📝 Variables de Entorno

### Backend (.env en backend/)
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=sistema_trazabilidad_lavanderia
DB_PORT=3306
JWT_SECRET=tu-secret-super-seguro
JWT_EXPIRES_IN=24h
```

### Frontend (.env en frontend/)
```env
VITE_API_URL=http://localhost:3000
```


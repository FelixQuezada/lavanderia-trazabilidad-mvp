# Frontend React - Sistema de Trazabilidad Lavandería

## 🚀 Inicio Rápido

### Instalación

```bash
cd frontend
npm install
```

### Desarrollo

```bash
npm run dev
```

El frontend se abrirá automáticamente en `http://localhost:5173`

### Build para Producción

```bash
npm run build
```

Los archivos compilados estarán en la carpeta `dist/`

## 📋 Características

### 1. Autenticación JWT
- Login y registro de usuarios
- Protección de rutas
- Tokens almacenados en localStorage
- Verificación automática de tokens

### 2. Dashboard
- Métricas generales del sistema
- Guías por estado
- Guías por hotel
- Prendas más procesadas
- Clusters activos

### 3. Registrar Guía
- Formulario completo para registro de nuevas guías
- Agregar múltiples prendas dinámicamente
- Validación de campos
- Integración con API

### 4. Consultar Guía
- Búsqueda por ID o número de guía
- Visualización completa de detalles
- Historial de trazabilidad
- Información de cluster asignado

### 5. Clusters
- Visualización de clusters generados
- Estadísticas de cada cluster
- Información sobre agrupaciones

## 🔧 Configuración

### Variables de Entorno

Crea un archivo `.env` en la raíz del frontend:

```env
VITE_API_URL=http://localhost:3000
```

Para producción, cambia a tu endpoint de API Gateway:
```env
VITE_API_URL=https://xxxxx.execute-api.us-east-1.amazonaws.com/prod
```

## 📦 Dependencias

- **react**: ^18.2.0
- **react-dom**: ^18.2.0
- **react-router-dom**: ^6.20.1
- **axios**: ^1.6.2

## 🏗️ Estructura

```
frontend/
├── src/
│   ├── components/
│   │   ├── Layout.jsx
│   │   └── Layout.css
│   ├── contexts/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Dashboard.jsx
│   │   ├── RegistrarGuia.jsx
│   │   ├── ConsultarGuia.jsx
│   │   └── Clusters.jsx
│   ├── services/
│   │   └── api.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.js
```

## 🔐 Autenticación

El frontend usa JWT para autenticación:

1. **Login**: POST `/auth/login` con username y password
2. **Registro**: POST `/auth/register` con datos del usuario
3. **Token**: Se almacena en localStorage
4. **Protección**: Las rutas protegidas verifican el token automáticamente

## 📱 Responsive

El frontend es completamente responsive y se adapta a:
- Desktop
- Tablet
- Mobile

## 🐛 Troubleshooting

### Error de CORS
Si encuentras errores de CORS, asegúrate de que:
1. API Gateway tenga CORS habilitado
2. Las funciones Lambda devuelvan los headers CORS correctos

### Error de conexión
- Verifica que la URL de la API sea correcta en `.env`
- Asegúrate de que el servidor esté funcionando
- Revisa la consola del navegador para más detalles

### Token expirado
- El token expira después de 24 horas (configurable)
- Si expira, el usuario será redirigido al login automáticamente

## 📝 Notas

- El frontend es una SPA (Single Page Application) con React Router
- Los tokens JWT se almacenan en localStorage
- Compatible con navegadores modernos (Chrome, Firefox, Safari, Edge)
- Usa Vite como bundler para desarrollo rápido

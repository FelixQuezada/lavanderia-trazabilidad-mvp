# Sistema de Gestión Inteligente - Trazabilidad Lavandería

## 📖 Descripción

Sistema de gestión inteligente con clustering K-means para optimizar la trazabilidad de procesos logísticos en lavanderías industriales del sector hotelero.

**Empresa objetivo**: WET CLEANING PERÚ S.A.C.

## 🎯 Objetivo del Proyecto

Resolver problemas de trazabilidad:
- Extravío de prendas
- Errores en las guías
- Búsquedas manuales de lotes
- Reclamos por trazabilidad

## 🏗️ Arquitectura

### Tecnologías
- **Frontend**: react
- **Backend**: Node.js (Lambda Functions)
- **Base de Datos**: MySQL (AWS RDS)
- **APIs**: AWS API Gateway
- **Analítica**: Python (pandas, scikit-learn) - K-means clustering
- **Cloud**: AWS (Lambda, RDS, API Gateway, S3, CloudWatch)

### Estructura del Proyecto

```
Proyecto Lavanderia/
├── BD/
│   └── lavanderia.sql          # Script de creación de BD y datos de ejemplo
├── backend/
│   ├── lambda_functions/
│   │   ├── registrar_guia.js    # POST /guias
│   │   ├── obtener_guia.js      # GET /guias/{id}
│   │   ├── dashboard_resumen.js # GET /dashboards/resumen
│   │   └── auth.js              # POST /auth/login, /auth/register
│   ├── package.json             # Dependencias Node.js
│   └── README.md                # Documentación backend
├── frontend/
│   ├── src/
│   │   ├── components/         # Componentes React
│   │   ├── pages/              # Páginas (Login, Dashboard, etc.)
│   │   ├── contexts/           # Context API (Auth)
│   │   ├── services/           # Servicios API
│   │   └── App.jsx             # Componente principal
│   ├── package.json            # Dependencias React
│   └── vite.config.js          # Configuración Vite
├── scripts/
│   ├── clustering_kmeans.py    # Script de análisis K-means
│   └── test_connection.py      # Script de prueba de conexión
├── ejemplos/
│   └── ejemplo_request_post_guia.json # Ejemplo de request
├── GUIA_DESPLIEGUE_AWS.md      # Guía completa de despliegue
└── README.md                    # Este archivo
```

## 🚀 Inicio Rápido

### 1. Base de Datos

Ejecuta el script SQL en MySQL:
```bash
mysql -u usuario -p < BD/lavanderia.sql
```

### 2. Configurar Variables de Entorno

```bash
export DB_HOST=localhost
export DB_USER=admin
export DB_PASSWORD=tu_password
export DB_NAME=sistema_trazabilidad_lavanderia
export DB_PORT=3306
```

### 3. Instalar Dependencias Backend

```bash
cd backend
npm install
```

### 4. Instalar Dependencias Frontend

```bash
cd frontend
npm install
```

### 5. Ejecutar Frontend (Desarrollo)

```bash
cd frontend
npm run dev
```

El frontend se abrirá en `http://localhost:5173`

### 6. Ejecutar Clustering

```bash
python scripts/clustering_kmeans.py
```

## 📡 Endpoints API

### POST /auth/login
Inicia sesión y obtiene token JWT.

**Request:**
```json
{
  "username": "operario01",
  "password": "password123"
}
```

### POST /auth/register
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

### POST /guias
Registra una nueva guía de lavandería. **Requiere autenticación JWT.**

**Request Body:**
```json
{
  "hotel_id": "uuid-del-hotel",
  "numero_guia": "GUI-2024-001",
  "fecha_recepcion": "2024-01-20 10:00:00",
  "fecha_entrega_prometida": "2024-01-22 18:00:00",
  "tipo_servicio": "normal",
  "detalles": [
    {
      "tipo_prenda": "sabana_doble",
      "cantidad": 5,
      "estado_prenda": "optimo"
    }
  ]
}
```

### GET /guias/{id}
Obtiene los detalles completos de una guía. **Requiere autenticación JWT.**

### PUT /guias/{id}/estado
Actualiza el estado de una guía en el workflow. **Requiere autenticación JWT.**

**Request Body:**
```json
{
  "estado_nuevo": "clasificacion",
  "observacion": "Prendas clasificadas por tipo y color",
  "usuario": "operario01"
}
```

**Estados válidos del workflow:**
1. `recepcion` - Recepción de la guía
2. `clasificacion` - Clasificación de prendas
3. `lavado` - Proceso de lavado
4. `secado` - Proceso de secado
5. `planchado` - Proceso de planchado
6. `control_calidad` - Control de calidad
7. `empaquetado` - Empaquetado
8. `despacho` - Despacho
9. `entrega` - Entrega final
10. `incidencia` - Estado especial para problemas (puede ocurrir en cualquier momento)

**Validaciones:**
- Solo se puede avanzar al siguiente estado o retroceder un estado (para correcciones)
- No se pueden saltar estados
- El estado `incidencia` puede marcarse en cualquier momento
- Una vez en `entrega`, no se pueden hacer más cambios

### GET /dashboards/resumen
Obtiene métricas y resumen para el dashboard. **Requiere autenticación JWT.**

## 🔄 Workflow de Trazabilidad

El sistema implementa un workflow completo de estados para cada guía:

1. **Recepción** - La guía es recibida en el sistema
2. **Clasificación** - Las prendas son clasificadas por tipo y características
3. **Lavado** - Proceso de lavado de las prendas
4. **Secado** - Proceso de secado
5. **Planchado** - Proceso de planchado
6. **Control de Calidad** - Revisión y control de calidad
7. **Empaquetado** - Empaquetado de las prendas
8. **Despacho** - Preparación para despacho
9. **Entrega** - Entrega final al cliente

**Características:**
- ✅ Validación del orden de estados (no se pueden saltar etapas)
- ✅ Historial completo de cambios con timestamps
- ✅ Registro de usuario que realiza cada cambio
- ✅ Observaciones opcionales en cada cambio
- ✅ Estado especial "Incidencia" para problemas
- ✅ Visualización del workflow en tiempo real

## 📊 Modelo de Datos

### Tablas Principales

- **hoteles**: Información de clientes (hoteles)
- **guias_maestras**: Cabecera de guías de lavandería (con estado_actual del workflow)
- **guia_detalles**: Detalle de prendas por guía
- **eventos_trazabilidad**: Log completo de cambios de estado con historial
- **clusters_resultados**: Resultados del análisis K-means
- **guias_clusters**: Asignación de guías a clusters

## 🔬 Clustering K-means

El script `clustering_kmeans.py` analiza las guías y las agrupa en clusters según:
- Volumen de prendas
- Complejidad
- Tiempo de procesamiento
- Tipo de servicio
- Categoría del hotel

Esto permite:
- Identificar patrones operativos
- Optimizar la asignación de recursos
- Predecir tiempos de procesamiento
- Mejorar la trazabilidad

## 📝 Despliegue en AWS

Consulta la guía completa: [GUIA_DESPLIEGUE_AWS.md](GUIA_DESPLIEGUE_AWS.md)

## 🧪 Datos de Ejemplo

El script `BD/lavanderia.sql` incluye:
- 4 hoteles de ejemplo
- 10 guías de ejemplo
- Detalles de prendas
- Eventos de trazabilidad

## 📈 MVP para Demo

Este MVP incluye:
- ✅ **Frontend React** completo y moderno
- ✅ **Autenticación JWT** (alternativa gratuita a Cognito)
- ✅ Registro digital de guías (API + UI)
- ✅ **Workflow completo de trazabilidad** con 9 estados
- ✅ **Validación de orden de estados** (no se pueden saltar etapas)
- ✅ **Historial completo de cambios** con timestamps y usuarios
- ✅ **Visualización del workflow** en tiempo real
- ✅ Almacenamiento en BD (RDS)
- ✅ Script de clustering K-means
- ✅ Dashboard de métricas (API + UI)
- ✅ Consulta de guías con trazabilidad completa
- ✅ Visualización de clusters
- ✅ Protección de rutas con autenticación

## 🖥️ Frontend React

El frontend React incluye:

1. **Autenticación**: Login y registro de usuarios con JWT
2. **Dashboard**: Métricas generales, guías por estado, por hotel, prendas procesadas y clusters
3. **Registrar Guía**: Formulario completo para crear nuevas guías con múltiples prendas
4. **Consultar Guía**: Búsqueda y visualización detallada de guías con historial de trazabilidad
5. **Clusters**: Visualización de los clusters generados por K-means

**Tecnologías:**
- React 18
- React Router DOM
- Axios para peticiones HTTP
- Context API para manejo de estado de autenticación
- Vite como bundler

Para más detalles, consulta: [frontend/README.md](frontend/README.md)

## 🔐 Seguridad y Autenticación

### Autenticación JWT (Alternativa Gratuita a Cognito)

Este proyecto implementa **autenticación JWT** como alternativa **100% gratuita** a AWS Cognito.

**¿Por qué JWT en lugar de Cognito?**
- ✅ **Completamente gratuito** (sin límites de usuarios)
- ✅ Control total sobre la autenticación
- ✅ Más simple para MVP/demo
- ✅ No depende de servicios externos
- ✅ Funciona perfectamente con Lambda

**AWS Cognito Free Tier:**
- 50,000 MAUs (Monthly Active Users) gratis
- Después: $0.0055 por MAU adicional
- Para MVP puede ser suficiente, pero JWT es **100% gratuito**

**Endpoints de Autenticación:**
- `POST /auth/login` - Iniciar sesión
- `POST /auth/register` - Registrar nuevo usuario
- `POST /auth/verify` - Verificar token

**Nota**: Este es un MVP para demo. En producción:
- ✅ Autenticación JWT implementada
- ⚠️ Considera Cognito para escalabilidad masiva
- ⚠️ Restringe acceso a RDS
- ⚠️ Usa VPC para Lambda
- ⚠️ Implementa rate limiting en API Gateway
- ⚠️ Encripta datos sensibles

## 📞 Contacto

Proyecto de tesis - Ingeniería de Sistemas

---

**Versión**: 1.0 MVP  
**Fecha**: 2024


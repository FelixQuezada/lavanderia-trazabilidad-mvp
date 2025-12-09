# Guía de Despliegue en AWS - Sistema de Trazabilidad Lavandería

## 📋 Resumen del MVP

Este MVP incluye:
- **APIs REST** para registro y consulta de guías (API Gateway + Lambda)
- **Base de datos MySQL** en RDS con modelo completo
- **Script de clustering K-means** para análisis de patrones
- **Dashboard de métricas** para visualización

---

## 🏗️ Arquitectura AWS

```
Usuario/Postman
    ↓
API Gateway
    ↓
Lambda Functions (Python)
    ↓
RDS MySQL (sistema_trazabilidad_lavanderia)
    ↓
S3 (opcional, para logs)
```

### Servicios AWS Utilizados:
- **RDS MySQL**: Base de datos principal
- **Lambda**: Funciones serverless para APIs
- **API Gateway**: Endpoints REST
- **IAM**: Roles y permisos
- **CloudWatch**: Logs y monitoreo

---

## 📝 Paso 1: Crear Base de Datos RDS MySQL

### 1.1 Crear Instancia RDS

1. Ve a la consola de AWS → **RDS**
2. Click en **"Create database"**
3. Configuración recomendada para **demo/desarrollo**:
   - **Engine**: MySQL (versión 8.0 o superior)
   - **Template**: Free tier (si aplica) o Dev/Test
   - **DB instance identifier**: `lavanderia-db`
   - **Master username**: `admin` (o el que prefieras)
   - **Master password**: Genera una contraseña segura (guárdala)
   - **DB instance class**: `db.t3.micro` (suficiente para demo)
   - **Storage**: 20 GB (mínimo)
   - **VPC**: Default VPC o crea una nueva
   - **Public access**: **Sí** (para facilitar conexión desde Lambda)
   - **Security group**: Crea uno nuevo o usa existente

4. Click en **"Create database"**
5. Espera 5-10 minutos a que esté disponible

### 1.2 Configurar Security Group

1. Ve a **EC2 → Security Groups**
2. Selecciona el security group asociado a tu RDS
3. Agrega regla de entrada:
   - **Type**: MySQL/Aurora
   - **Port**: 3306
   - **Source**: Tu IP o 0.0.0.0/0 (solo para demo, en producción restringe)

### 1.3 Ejecutar Script SQL

1. Obtén el **Endpoint** de tu instancia RDS (ej: `lavanderia-db.xxxxx.us-east-1.rds.amazonaws.com`)
2. Conéctate usando MySQL Workbench, DBeaver, o línea de comandos:
   ```bash
   mysql -h [ENDPOINT] -u admin -p
   ```
3. Ejecuta el script `BD/lavanderia.sql` completo
4. Verifica que las tablas se crearon:
   ```sql
   USE sistema_trazabilidad_lavanderia;
   SHOW TABLES;
   ```

---

## 📝 Paso 2: Crear Lambda Functions

### 2.1 Preparar Paquete para Lambda

Las funciones Lambda necesitan `pymysql`. Opciones:

**Opción A: Usar Capa Lambda (Recomendado)**
1. Descarga la capa precompilada de pymysql desde:
   - https://github.com/jetbrains-infra/pylambda-pymysql
   - O busca "pymysql lambda layer" en GitHub
2. Crea una capa en Lambda con el paquete

**Opción B: Incluir en el deployment package**
1. Crea un directorio temporal:
   ```bash
   mkdir lambda_package
   cd lambda_package
   ```
2. Instala pymysql:
   ```bash
   pip install pymysql -t .
   ```
3. Copia el código de la función Lambda
4. Crea un ZIP:
   ```bash
   zip -r funcion_lambda.zip .
   ```

### 2.2 Crear Función Lambda: registrar_guia

1. Ve a **Lambda → Functions → Create function**
2. Configuración:
   - **Function name**: `lavanderia-registrar-guia`
   - **Runtime**: Python 3.11
   - **Architecture**: x86_64
3. Click **"Create function"**
4. En **Code source**, pega el contenido de `backend/lambda_functions/registrar_guia.py`
5. En **Configuration → Environment variables**, agrega:
   ```
   DB_HOST = [tu-endpoint-rds]
   DB_USER = admin
   DB_PASSWORD = [tu-password]
   DB_NAME = sistema_trazabilidad_lavanderia
   DB_PORT = 3306
   ```
6. En **Configuration → General configuration**, aumenta el timeout a **30 segundos**
7. En **Configuration → Permissions**, asegúrate de que el rol tenga permisos para:
   - VPC access (si Lambda está en VPC)
   - CloudWatch Logs

### 2.3 Crear Función Lambda: obtener_guia

1. Repite el proceso anterior con:
   - **Function name**: `lavanderia-obtener-guia`
   - **Código**: `backend/lambda_functions/obtener_guia.py`
   - **Mismas variables de entorno**

### 2.4 Crear Función Lambda: dashboard_resumen

1. Repite el proceso anterior con:
   - **Function name**: `lavanderia-dashboard-resumen`
   - **Código**: `backend/lambda_functions/dashboard_resumen.py`
   - **Mismas variables de entorno**

---

## 📝 Paso 3: Configurar API Gateway

### 3.1 Crear API REST

1. Ve a **API Gateway → Create API**
2. Selecciona **REST API → Build**
3. Configuración:
   - **API name**: `lavanderia-api`
   - **Endpoint Type**: Regional
4. Click **"Create API"**

### 3.2 Crear Recursos y Métodos

#### POST /guias
1. Click en **"Actions" → "Create Resource"**
   - **Resource Name**: `guias`
   - **Resource Path**: `guias`
2. Selecciona `/guias` → **"Actions" → "Create Method"**
   - **Method**: POST
   - **Integration type**: Lambda Function
   - **Lambda Function**: `lavanderia-registrar-guia`
   - **Use Lambda Proxy integration**: ✅ (marcar)
3. Click **"Save"** y autoriza la integración

#### GET /guias/{id}
1. Bajo `/guias`, crea un recurso hijo:
   - **Resource Name**: `{id}`
   - **Resource Path**: `{id}`
2. Selecciona `/guias/{id}` → **"Actions" → "Create Method"**
   - **Method**: GET
   - **Integration type**: Lambda Function
   - **Lambda Function**: `lavanderia-obtener-guia`
   - **Use Lambda Proxy integration**: ✅
3. Click **"Save"**

#### GET /dashboards/resumen
1. Crea recurso `/dashboards`
2. Bajo `/dashboards`, crea recurso `/resumen`
3. Crea método GET apuntando a `lavanderia-dashboard-resumen`

### 3.3 Habilitar CORS

Para cada método (POST, GET):
1. Selecciona el método
2. Click **"Actions" → "Enable CORS"**
3. Deja valores por defecto y click **"Enable CORS and replace existing CORS headers"**

### 3.4 Desplegar API

1. Click **"Actions" → "Deploy API"**
2. **Deployment stage**: `[New Stage]` o `prod`
   - **Stage name**: `prod`
   - **Stage description**: Producción
3. Click **"Deploy"**
4. **Anota la Invoke URL** (ej: `https://xxxxx.execute-api.us-east-1.amazonaws.com/prod`)

---

## 📝 Paso 4: Probar Endpoints

### 4.1 Probar POST /guias

Usando **Postman** o **curl**:

```bash
curl -X POST https://[tu-api-url]/prod/guias \
  -H "Content-Type: application/json" \
  -d '{
    "hotel_id": "[obtener-de-BD]",
    "numero_guia": "GUI-2024-TEST-001",
    "fecha_recepcion": "2024-01-20 10:00:00",
    "fecha_entrega_prometida": "2024-01-22 18:00:00",
    "tipo_servicio": "normal",
    "peso_total_kg": 10.5,
    "complejidad_estimada": "media",
    "prioridad_cliente": "alta",
    "detalles": [
      {
        "tipo_prenda": "sabana_doble",
        "cantidad": 5,
        "estado_prenda": "optimo",
        "tiempo_procesamiento_min": 45,
        "complejidad_prenda": "media"
      },
      {
        "tipo_prenda": "toalla_banio",
        "cantidad": 10,
        "estado_prenda": "optimo",
        "tiempo_procesamiento_min": 30,
        "complejidad_prenda": "baja"
      }
    ]
  }'
```

### 4.2 Probar GET /guias/{id}

```bash
curl https://[tu-api-url]/prod/guias/GUI-2024-TEST-001
```

### 4.3 Probar GET /dashboards/resumen

```bash
curl https://[tu-api-url]/prod/dashboards/resumen
```

---

## 📝 Paso 5: Ejecutar Script de Clustering K-means

### 5.1 Configurar Entorno Local

1. Instala dependencias:
   ```bash
   pip install -r backend/requirements.txt
   ```

### 5.2 Configurar Variables de Entorno

Crea un archivo `.env` o exporta variables:

```bash
export DB_HOST=[tu-endpoint-rds]
export DB_USER=admin
export DB_PASSWORD=[tu-password]
export DB_NAME=sistema_trazabilidad_lavanderia
export DB_PORT=3306
```

### 5.3 Ejecutar Script

```bash
cd scripts
python clustering_kmeans.py
```

### 5.4 Verificar Resultados

Consulta en MySQL:
```sql
SELECT * FROM clusters_resultados;
SELECT * FROM guias_clusters LIMIT 10;
```

---

## 📝 Paso 6: Escenario de Demo (5-10 minutos)

### Secuencia Recomendada:

1. **Registrar nueva guía** (2 min)
   - Usar Postman para POST /guias
   - Mostrar respuesta exitosa

2. **Consultar guía** (1 min)
   - GET /guias/{id}
   - Mostrar detalles completos

3. **Ver dashboard** (1 min)
   - GET /dashboards/resumen
   - Mostrar métricas en Postman o formato JSON

4. **Ejecutar clustering** (3 min)
   - Ejecutar script Python
   - Mostrar resultados en consola
   - Explicar cómo agrupa las guías

5. **Consultar clusters** (2 min)
   - Query SQL para ver clusters_resultados
   - Explicar cómo mejora la trazabilidad

6. **Cierre** (1 min)
   - Resumir beneficios: trazabilidad, optimización, reducción de pérdidas

---

## 🔧 Troubleshooting

### Error: "Unable to connect to database"
- Verifica que el Security Group de RDS permita conexiones desde Lambda
- Verifica que las variables de entorno en Lambda sean correctas
- Si Lambda está en VPC, asegúrate de que tenga acceso a RDS

### Error: "Module pymysql not found"
- Agrega una Lambda Layer con pymysql
- O incluye pymysql en el deployment package

### Error: "Timeout"
- Aumenta el timeout de Lambda a 30-60 segundos
- Verifica que RDS esté accesible

### Error en Clustering: "Not enough data"
- Asegúrate de tener al menos 3-5 guías en estado 'entregado' o 'despachado'
- Ejecuta más INSERTs de ejemplo desde `lavanderia.sql`

---

## 📊 Próximos Pasos (Post-MVP)

- [ ] Autenticación con AWS Cognito
- [ ] Frontend web simple (React/Vue)
- [ ] Integración con Power BI
- [ ] Notificaciones (SNS)
- [ ] Almacenamiento de logs en S3
- [ ] Optimización de queries
- [ ] Cache con ElastiCache

---

## 📞 Soporte

Para problemas específicos, revisa:
- **CloudWatch Logs** de cada Lambda function
- **RDS Logs** en la consola de AWS
- **API Gateway Logs** para errores de integración

---

**¡Listo para la demo!** 🚀


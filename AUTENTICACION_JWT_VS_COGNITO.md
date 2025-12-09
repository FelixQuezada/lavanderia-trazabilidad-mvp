# Autenticación JWT vs AWS Cognito - Comparación de Costos

## 💰 Resumen de Costos

### AWS Cognito

**Free Tier:**
- ✅ 50,000 MAUs (Monthly Active Users) gratis
- ✅ Después: **$0.0055 por MAU adicional**

**Ejemplo de costos:**
- 50,000 usuarios: **$0/mes** (gratis)
- 100,000 usuarios: **$275/mes** (50,000 × $0.0055)
- 200,000 usuarios: **$825/mes** (150,000 × $0.0055)

**Características:**
- ✅ UI de login predefinida
- ✅ Gestión automática de usuarios
- ✅ Integración con otros servicios AWS
- ✅ Escalabilidad automática
- ⚠️ Costos crecientes con más usuarios
- ⚠️ Dependencia de servicios AWS

### JWT (Implementación Propia)

**Costo:**
- ✅ **$0/mes** (100% gratuito, sin límites)
- ✅ Solo pagas por Lambda y RDS (que ya usas)

**Características:**
- ✅ Completamente gratuito
- ✅ Control total sobre la autenticación
- ✅ Sin límites de usuarios
- ✅ Más simple para MVP/demo
- ⚠️ Debes manejar refresh tokens manualmente
- ⚠️ No tiene UI de login predefinida (pero ya la creamos en React)
- ⚠️ Debes gestionar la seguridad tú mismo

## 📊 Comparación para tu Proyecto

### Para MVP/Demo (Tesis)

| Característica | Cognito | JWT |
|---------------|---------|-----|
| **Costo** | Gratis hasta 50K MAUs | **100% Gratis** |
| **Complejidad** | Media | Baja |
| **Control** | Limitado | Total |
| **Escalabilidad** | Automática | Manual |
| **UI Login** | Predefinida | **Ya creada en React** |
| **Ideal para MVP** | ⚠️ | ✅ **SÍ** |

### Recomendación para tu Tesis

**Usa JWT porque:**
1. ✅ **100% gratuito** - No hay riesgo de costos inesperados
2. ✅ **Ya implementado** - Frontend React con login completo
3. ✅ **Suficiente para demo** - No necesitas millones de usuarios
4. ✅ **Control total** - Puedes personalizar todo
5. ✅ **Más simple** - Menos servicios AWS que configurar

**Considera Cognito si:**
- Necesitas más de 50,000 usuarios activos
- Quieres UI de login sin desarrollar
- Necesitas integración con otros servicios AWS
- Tienes presupuesto para producción

## 🔐 Implementación Actual

### Backend (Node.js Lambda)
- ✅ `auth.js` - Endpoints de login, registro y verificación
- ✅ JWT con `jsonwebtoken`
- ✅ Hash de passwords con `bcryptjs`
- ✅ Tabla `usuarios` en MySQL

### Frontend (React)
- ✅ Página de Login
- ✅ Página de Registro
- ✅ Protección de rutas
- ✅ Context API para manejo de estado
- ✅ Interceptores Axios para agregar token

### Seguridad Implementada
- ✅ Passwords hasheados con bcrypt
- ✅ Tokens JWT firmados
- ✅ Expiración de tokens (24h por defecto)
- ✅ Verificación de tokens en cada request
- ✅ Rutas protegidas en frontend

## 📝 Costos Reales del Proyecto

Con JWT, solo pagas por:
- **Lambda**: Free tier (1M requests/mes gratis)
- **RDS**: Free tier (750 horas/mes gratis) o db.t3.micro (~$15/mes)
- **API Gateway**: Free tier (1M requests/mes gratis)
- **JWT**: **$0** (gratis)

**Total estimado para demo: $0-15/mes** (solo RDS si excedes free tier)

Con Cognito adicional:
- **Cognito**: $0 hasta 50K MAUs, luego $0.0055/MAU
- **Total**: Depende de usuarios activos

## ✅ Conclusión

Para tu proyecto de tesis (MVP/demo), **JWT es la mejor opción**:
- ✅ Gratis
- ✅ Ya implementado
- ✅ Suficiente para demostración
- ✅ Sin sorpresas de costos

**Cognito es mejor para producción a gran escala**, pero para demo no es necesario.


Actúa como un Arquitecto Cloud Senior en AWS + Data Engineer + Backend Developer.
Necesito que, a partir de mi proyecto de tesis y mis restricciones, me digas exactamente qué debo construir y además me entregues artefactos listos para usar o casi listos (scripts, plantillas, código ejemplo) para yo solo desplegar en AWS.

🎓 Contexto de mi proyecto (úsalo siempre)

Estoy desarrollando un proyecto de tesis de Ingeniería de Sistemas con este título:

“Sistema de gestión inteligente con clustering K-means para optimizar la trazabilidad de procesos logísticos en lavanderías industriales del sector hotelero”.

La empresa objetivo es WET CLEANING PERÚ S.A.C., una lavandería industrial que atiende hoteles.
El problema central es la baja trazabilidad de las prendas/lotes:

Extravío de prendas

Errores en las guías

Búsquedas manuales de lotes

Reclamos por trazabilidad

La solución propuesta (ya definida en mis entregables) es un sistema modular con:

Módulo de captura y digitalización de guías (registro digital de guías con validaciones).

Repositorio operacional de trazabilidad (base de datos estructurada).

Motor analítico de minería de datos (K-means) para identificar patrones en lotes/clientes.

Dashboards para visualizar métricas y trazabilidad (antes/después).

Tecnologías objetivo (según mi propuesta técnica y factibilidad):

AWS: Lambda, API Gateway, RDS (MySQL), S3, CloudWatch, IAM (y opcionalmente Cognito).

Backend: Python o Node.js (puedes sugerirme el que sea más práctico para la demo).

Analítica / K-means: Python (pandas, scikit-learn).

Visualización: Power BI o similar (puedes asumir Power BI).

Mi objetivo inmediato NO es tener todo el sistema productivo, sino un MVP funcional para demo de PI2, donde pueda mostrar:

Registro digital de una guía (o varias) desde una interfaz simple o vía API.

Almacenamiento en la BD en AWS.

Un script/proceso que corra K-means sobre datos de ejemplo (guías/lotes) y genere resultados.

Algún dashboard o salida visual simple (puede ser tabla/JSON/gráfico básico) que evidencie la mejora o el análisis.

Tengo ya definido en mis documentos:

Arquitectura técnica base (capas, módulos, uso de AWS).

Modelo de datos conceptual (guías, hoteles, prendas, etc.).

Factibilidad técnica y económica (uso de AWS serverless y RDS).

Indicadores de éxito (reducción de pérdidas, reclamos, etc.).

🧩 LO QUE QUIERO QUE ME ENTREGUES

Quiero que me des un plan concreto de construcción + artefactos técnicos para que yo solo tenga que adaptar y desplegar en AWS.

Decidir por mí el MVP exacto para la demo

Qué módulos mínimos debo implementar para la demo (por ejemplo: captura de guías + almacenamiento + script de clustering + endpoint de consulta).

Qué no es necesario implementar aún y puedo dejar fuera para no complicarme (por ejemplo: portal del cliente, autenticación compleja, etc.).

Diseñar la arquitectura mínima en AWS para la demo
Dame un diseño concreto con:

Servicios AWS a usar (Lambda, API Gateway, RDS, S3, etc.).

Cómo se conectan entre sí (flujo de datos desde la guía hasta el clustering).

Diagrama textual del flujo: “Usuario → API Gateway → Lambda → RDS… etc.”

Definir el modelo de datos mínimo en MySQL (RDS)

Tablas mínimas necesarias para la demo (por ejemplo: hoteles, guias, detalle_prendas, etc.).

Para cada tabla:

Nombre de tabla

Columnas, tipos de datos, claves primarias/foráneas

Relaciones

Genera el script SQL completo para crear estas tablas en MySQL (RDS).

Definir y generar las APIs necesarias (API Gateway + Lambda)

Lista de endpoints mínimos para la demo, por ejemplo:

POST /guias → registrar una guía nueva

GET /guias/{id} → obtener guía

GET /dashboards/resumen → obtener indicadores simples para demo

Para cada endpoint, detalla:

Método HTTP

Ruta

Parámetros de entrada (body JSON)

Respuesta esperada (ejemplo JSON)

Genera ejemplo de código Lambda en [elige el lenguaje más práctico para la demo: Python o Node.js] que:

Reciba el evento desde API Gateway

Valide el body (campos obligatorios)

Inserte en la tabla MySQL correspondiente

Devuelva un JSON de éxito o error manejado

Pipeline simple para el motor de clustering K-means

Definir cómo voy a correr K-means para la demo:

¿Lambda que lee de RDS y escribe resultados en otra tabla?

¿Script Python offline que lea datos exportados y devuelva resultados?

Propón la opción más simple para la demo, pero que se vea “inteligente” y alineada a mi tesis.

Genera un script Python de ejemplo que:

Lea datos de ejemplo (puede ser desde un CSV o desde la BD, tú decide lo más simple).

Aplique K-means (con scikit-learn) a variables operativas típicas (ejemplo: cantidad de prendas, tiempos, hotel, etc.).

Devuelva o imprima los clústeres de forma entendible para mostrar en la demo.

Datos de ejemplo para cargar y probar

Diseña unas 10–20 filas de ejemplo para las tablas principales (guias, hoteles, detalle).

Entrégame esos datos en formato:

INSERT INTO ... para MySQL

O en CSV si lo necesitas para el script de clustering

Guía paso a paso para desplegar la demo
Dame una guía por pasos, orientada a alguien que ya conoce lo básico de AWS, que diga:

Paso 1: Crear RDS MySQL con parámetros recomendados de prueba

Paso 2: Ejecutar script SQL de creación de tablas

Paso 3: Crear funciones Lambda y pegarlas en la consola con el código que me diste

Paso 4: Configurar API Gateway con las rutas sugeridas

Paso 5: Probar los endpoints con Postman o curl

Paso 6: Ejecutar el script de clustering y mostrar resultados

Preparar la demo para mi asesor

Sugiere un escenario de demostración concreto de 5–10 minutos, por ejemplo:

Registrar una guía nueva vía API o interfaz

Mostrar que quedó grabada en la BD

Ejecutar el script de clustering

Mostrar cómo se agrupan los hoteles/lotes

Explicar brevemente cómo eso mejora la trazabilidad

🧾 Estilo de la respuesta

Respóndeme en español.

Estructura la respuesta en secciones claras según los puntos 1 al 8.

Dame código y scripts listos para copiar/pegar (aunque sean plantillas que yo deba ajustar).

Evita explicaciones teóricas largas; prioriza cosas que pueda usar directamente para construir y desplegar.

Si necesitas asumir algo (por ejemplo nombres de columnas, tipos de datos, región AWS), haz una suposición razonable y dilo explícitamente.

A partir de todo lo anterior, define por mí qué construir para el MVP de demo y entrégame los artefactos técnicos necesarios (scripts SQL, código Lambda, script Python de K-means, pasos de despliegue) para que yo pueda implementarlo en AWS con el menor retrabajo posible.
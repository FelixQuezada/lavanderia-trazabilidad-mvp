"""
Script de Clustering K-means para Análisis de Trazabilidad
Descripción: Aplica algoritmo K-means a las guías de lavandería para identificar patrones
y optimizar la trazabilidad de procesos logísticos.

Uso:
    python clustering_kmeans.py

Requisitos:
    - Conexión a base de datos MySQL (RDS)
    - Librerías: pandas, scikit-learn, pymysql, numpy
"""

import pymysql
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score
import json
import os

# Configuración de base de datos
DB_CONFIG = {
    'host': os.environ.get('DB_HOST', 'localhost'),
    'user': os.environ.get('DB_USER', 'root'),
    'password': os.environ.get('DB_PASSWORD', 'Admin1234!'),
    'database': os.environ.get('DB_NAME', 'sistema_trazabilidad_lavanderia'),
    'port': int(os.environ.get('DB_PORT', 3306))
}


def obtener_datos_para_clustering():
    """
    Obtiene datos de guías desde la base de datos para aplicar clustering
    """
    connection = pymysql.connect(
        **DB_CONFIG, cursorclass=pymysql.cursors.DictCursor)

    try:
        query = """
            SELECT 
                g.guia_id,
                g.hotel_id,
                h.categoria as categoria_hotel,
                g.total_prendas,
                g.peso_total_kg,
                g.tipo_servicio,
                g.complejidad_estimada,
                g.prioridad_cliente,
                DATEDIFF(COALESCE(g.fecha_entrega_real, NOW()), g.fecha_recepcion) as dias_procesamiento,
                COUNT(DISTINCT d.detalle_id) as tipos_prendas_diferentes,
                AVG(d.tiempo_procesamiento_min) as tiempo_promedio_min,
                SUM(CASE WHEN d.complejidad_prenda = 'alta' THEN 1 ELSE 0 END) as prendas_alta_complejidad,
                SUM(CASE WHEN d.estado_prenda != 'optimo' THEN 1 ELSE 0 END) as prendas_con_incidencias
            FROM guias_maestras g
            JOIN hoteles h ON g.hotel_id = h.hotel_id
            LEFT JOIN guia_detalles d ON g.guia_id = d.guia_id
            WHERE g.estado_actual IN ('entrega', 'despacho', 'empaquetado')
            GROUP BY g.guia_id, g.hotel_id, h.categoria, g.total_prendas, 
                     g.peso_total_kg, g.tipo_servicio, g.complejidad_estimada,
                     g.prioridad_cliente, g.fecha_recepcion, g.fecha_entrega_real
            HAVING COUNT(d.detalle_id) > 0
        """

        df = pd.read_sql(query, connection)
        # Asegurar que guia_id sea string (puede venir como otro tipo desde MySQL)
        if 'guia_id' in df.columns:
            df['guia_id'] = df['guia_id'].astype(str)
        return df

    finally:
        connection.close()


def preparar_features(df):
    """
    Prepara las características (features) para el clustering
    Convierte variables categóricas a numéricas y normaliza
    """
    # Crear copia del dataframe
    df_features = df.copy()

    # Codificar variables categóricas
    # Tipo de servicio: normal=1, express=2, urgente=3
    servicio_map = {'normal': 1, 'express': 2, 'urgente': 3}
    df_features['tipo_servicio_num'] = df_features['tipo_servicio'].map(
        servicio_map)

    # Complejidad: baja=1, media=2, alta=3
    complejidad_map = {'baja': 1, 'media': 2, 'alta': 3}
    df_features['complejidad_num'] = df_features['complejidad_estimada'].map(
        complejidad_map)

    # Prioridad: baja=1, media=2, alta=3
    prioridad_map = {'baja': 1, 'media': 2, 'alta': 3}
    df_features['prioridad_num'] = df_features['prioridad_cliente'].map(
        prioridad_map)

    # Categoría hotel: hostal=1, 3_estrellas=2, 4_estrellas=3, 5_estrellas=4, boutique=5
    categoria_map = {
        'hostal': 1, '3_estrellas': 2, '4_estrellas': 3,
        '5_estrellas': 4, 'boutique': 5
    }
    df_features['categoria_hotel_num'] = df_features['categoria_hotel'].map(
        categoria_map)

    # Seleccionar features numéricas para clustering
    features = [
        'total_prendas',
        'peso_total_kg',
        'dias_procesamiento',
        'tipos_prendas_diferentes',
        'tiempo_promedio_min',
        'prendas_alta_complejidad',
        'prendas_con_incidencias',
        'tipo_servicio_num',
        'complejidad_num',
        'prioridad_num',
        'categoria_hotel_num'
    ]

    # Seleccionar solo las columnas que existen
    features_existentes = [f for f in features if f in df_features.columns]
    
    if len(features_existentes) != len(features):
        missing = set(features) - set(features_existentes)
        print(f"⚠️  Advertencia: Columnas faltantes: {missing}")
    
    # Seleccionar y llenar valores nulos
    df_features_selected = df_features[features_existentes].copy()
    df_features_selected = df_features_selected.fillna(0)
    
    # Convertir cada columna explícitamente a numérico
    for col in df_features_selected.columns:
        df_features_selected[col] = pd.to_numeric(df_features_selected[col], errors='coerce').fillna(0)
    
    # Convertir a array numpy
    X_array = df_features_selected.values.astype(float)

    # Asegurar que guia_ids sean strings
    guia_ids = df['guia_id'].astype(str).values
    return X_array, guia_ids


def aplicar_kmeans(X, n_clusters=3):
    """
    Aplica el algoritmo K-means a los datos
    """
    # Validar que hay suficientes datos
    n_samples = X.shape[0]
    if n_samples < 2:
        raise ValueError(f"Se necesitan al menos 2 muestras para clustering. Se encontraron {n_samples}")
    
    # Ajustar número de clusters si es necesario
    n_clusters = min(n_clusters, n_samples - 1, max(2, n_samples // 2))
    
    # Normalizar los datos
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Aplicar K-means
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    clusters = kmeans.fit_predict(X_scaled)

    # Calcular métricas solo si hay más de 1 cluster único
    unique_clusters = len(set(clusters))
    if unique_clusters < 2:
        print(f"⚠️  Advertencia: Solo se encontró {unique_clusters} cluster(s). Los datos pueden ser muy similares.")
        silhouette = -1.0  # Valor por defecto cuando no se puede calcular
    else:
        try:
            silhouette = silhouette_score(X_scaled, clusters)
        except ValueError as e:
            print(f"⚠️  Advertencia: No se pudo calcular silhouette score: {e}")
            silhouette = -1.0

    return kmeans, clusters, silhouette


def interpretar_clusters(df_original, clusters, centroides, n_clusters):
    """
    Interpreta los clusters y genera descripciones
    """
    # Crear copia para no modificar el original
    df_copy = df_original.copy()
    df_copy['cluster'] = clusters

    # Convertir columnas numéricas al inicio para todo el DataFrame
    numeric_cols = ['total_prendas', 'peso_total_kg', 'dias_procesamiento']
    for col in numeric_cols:
        if col in df_copy.columns:
            df_copy[col] = pd.to_numeric(df_copy[col], errors='coerce').fillna(0)
    
    # Convertir complejidad_num si existe
    if 'complejidad_num' in df_copy.columns:
        df_copy['complejidad_num'] = pd.to_numeric(df_copy['complejidad_num'], errors='coerce').fillna(0)

    # Calcular medianas del dataset completo para comparación (una sola vez)
    try:
        median_prendas = float(df_copy['total_prendas'].median()) if 'total_prendas' in df_copy.columns else 0.0
    except (TypeError, ValueError):
        median_prendas = 0.0
    
    try:
        median_dias = float(df_copy['dias_procesamiento'].median()) if 'dias_procesamiento' in df_copy.columns else 0.0
    except (TypeError, ValueError):
        median_dias = 0.0

    interpretaciones = []

    for i in range(n_clusters):
        cluster_data = df_copy[df_copy['cluster'] == i].copy()
        
        if len(cluster_data) == 0:
            continue

        # Calcular estadísticas del cluster con manejo de errores
        try:
            promedio_prendas = float(cluster_data['total_prendas'].mean()) if 'total_prendas' in cluster_data.columns else 0.0
        except (TypeError, ValueError):
            promedio_prendas = 0.0
        
        try:
            promedio_peso = float(cluster_data['peso_total_kg'].mean()) if 'peso_total_kg' in cluster_data.columns else 0.0
        except (TypeError, ValueError):
            promedio_peso = 0.0
        
        try:
            promedio_dias = float(cluster_data['dias_procesamiento'].mean()) if 'dias_procesamiento' in cluster_data.columns else 0.0
        except (TypeError, ValueError):
            promedio_dias = 0.0
        
        try:
            complejidad_promedio = float(cluster_data['complejidad_num'].mean()) if 'complejidad_num' in cluster_data.columns else 0.0
        except (TypeError, ValueError):
            complejidad_promedio = 0.0
        
        try:
            tipo_servicio_mas_comun = cluster_data['tipo_servicio'].mode()[0] if 'tipo_servicio' in cluster_data.columns and len(cluster_data['tipo_servicio'].mode()) > 0 else 'normal'
        except (IndexError, KeyError):
            tipo_servicio_mas_comun = 'normal'
        
        try:
            hoteles_unicos = cluster_data['hotel_id'].nunique() if 'hotel_id' in cluster_data.columns else 0
        except (TypeError, ValueError):
            hoteles_unicos = 0

        stats = {
            'total_guias': len(cluster_data),
            'promedio_prendas': promedio_prendas,
            'promedio_peso': promedio_peso,
            'promedio_dias': promedio_dias,
            'complejidad_promedio': complejidad_promedio,
            'tipo_servicio_mas_comun': tipo_servicio_mas_comun,
            'hoteles_unicos': hoteles_unicos
        }
        
        # Generar nombre y descripción del cluster
        if stats['promedio_prendas'] > median_prendas and median_prendas > 0:
            nombre = f"Cluster {i+1}: Lotes Grandes"
            descripcion = "Guías con alto volumen de prendas, requieren mayor tiempo de procesamiento"
        elif stats['complejidad_promedio'] > 2:
            nombre = f"Cluster {i+1}: Alta Complejidad"
            descripcion = "Guías con prendas de alta complejidad, requieren atención especializada"
        elif stats['promedio_dias'] < median_dias and median_dias > 0:
            nombre = f"Cluster {i+1}: Procesamiento Rápido"
            descripcion = "Guías con tiempos de procesamiento optimizados"
        else:
            nombre = f"Cluster {i+1}: Procesamiento Estándar"
            descripcion = "Guías con características promedio del sistema"

        try:
            centroide_val = centroides[i].tolist() if hasattr(centroides[i], 'tolist') else list(centroides[i]) if hasattr(centroides[i], '__iter__') else [centroides[i]]
        except (TypeError, AttributeError):
            centroide_val = []

        interpretaciones.append({
            'cluster_id': i + 1,
            'nombre_cluster': nombre,
            'descripcion': descripcion,
            'estadisticas': stats,
            'centroide': centroide_val
        })

    return interpretaciones


def guardar_resultados_clustering(interpretaciones, asignaciones):
    """
    Guarda los resultados del clustering en la base de datos
    """
    connection = pymysql.connect(
        **DB_CONFIG, cursorclass=pymysql.cursors.DictCursor)

    try:
        with connection.cursor() as cursor:
            # Limpiar clusters anteriores (opcional - comentar si quieres mantener histórico)
            # cursor.execute("DELETE FROM guias_clusters")
            # cursor.execute("DELETE FROM clusters_resultados")

            # Insertar nuevos clusters
            for cluster_info in interpretaciones:
                cursor.execute("""
                    INSERT INTO clusters_resultados 
                    (cluster_id, nombre_cluster, descripcion, caracteristicas, centroides, total_guias)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE
                        nombre_cluster = VALUES(nombre_cluster),
                        descripcion = VALUES(descripcion),
                        caracteristicas = VALUES(caracteristicas),
                        centroides = VALUES(centroides),
                        total_guias = VALUES(total_guias),
                        fecha_calculo = NOW()
                """, (
                    cluster_info['cluster_id'],
                    cluster_info['nombre_cluster'],
                    cluster_info['descripcion'],
                    json.dumps(cluster_info['estadisticas']),
                    json.dumps(cluster_info['centroide']),
                    cluster_info['estadisticas']['total_guias']
                ))

            # Insertar asignaciones de guías a clusters
            if asignaciones and len(asignaciones) > 0:
                # Primero verificar qué guías existen en la base de datos
                guia_ids_list = [str(guia_id) for guia_id, _ in asignaciones]
                
                if guia_ids_list:
                    placeholders = ','.join(['%s'] * len(guia_ids_list))
                    cursor.execute(f"""
                        SELECT guia_id FROM guias_maestras 
                        WHERE guia_id IN ({placeholders})
                    """, guia_ids_list)
                    guias_existentes_raw = cursor.fetchall()
                    # Normalizar a strings para comparación
                    guias_existentes = {str(row['guia_id']) for row in guias_existentes_raw}
                    
                    print(f"   ℹ️  {len(guias_existentes)} guías encontradas en la base de datos de {len(guia_ids_list)} solicitadas")
                    
                    # Solo insertar asignaciones para guías que existen
                    asignaciones_validas = 0
                    asignaciones_invalidas = 0
                    for guia_id, cluster_id in asignaciones:
                        guia_id_str = str(guia_id).strip()
                        if guia_id_str in guias_existentes:
                            try:
                                cursor.execute("""
                                    INSERT INTO guias_clusters (guia_id, cluster_id, fecha_asignacion)
                                    VALUES (%s, %s, NOW())
                                    ON DUPLICATE KEY UPDATE
                                        cluster_id = VALUES(cluster_id),
                                        fecha_asignacion = NOW()
                                """, (guia_id_str, cluster_id))
                                asignaciones_validas += 1
                            except Exception as e:
                                print(f"⚠️  Error al insertar asignación para guía {guia_id}: {e}")
                                asignaciones_invalidas += 1
                        else:
                            asignaciones_invalidas += 1
                    
                    if asignaciones_invalidas > 0:
                        print(f"   ⚠️  {asignaciones_invalidas} asignaciones omitidas (guías no encontradas)")
                        # Mostrar algunos ejemplos de guías no encontradas para debug
                        if asignaciones_invalidas <= 10:
                            no_encontradas = [str(gid) for gid, _ in asignaciones if str(gid).strip() not in guias_existentes]
                            print(f"   ℹ️  Ejemplos de guías no encontradas: {no_encontradas[:5]}")
                    if asignaciones_validas > 0:
                        print(f"   ✓ {asignaciones_validas} asignaciones guardadas correctamente")
                        # Verificar que se guardaron correctamente
                        cursor.execute("SELECT COUNT(*) as total FROM guias_clusters")
                        total_guardado = cursor.fetchone()['total']
                        print(f"   ℹ️  Total de asignaciones en BD: {total_guardado}")
                else:
                    print("   ⚠️  No hay asignaciones para guardar")
            else:
                print("   ⚠️  No hay asignaciones para guardar")

            connection.commit()
            print(f"   ✓ Resultados guardados en la base de datos")

    finally:
        connection.close()


def main():
    """
    Función principal que ejecuta el proceso de clustering
    """
    print("=" * 60)
    print("SISTEMA DE CLUSTERING K-MEANS - TRAZABILIDAD LAVANDERÍA")
    print("=" * 60)
    print()

    # 1. Obtener datos
    print("1. Obteniendo datos de la base de datos...")
    df = obtener_datos_para_clustering()

    if len(df) < 3:
        print("⚠ Error: Se necesitan al menos 3 guías para aplicar clustering")
        return

    print(f"   ✓ {len(df)} guías encontradas para análisis")
    print()

    # 2. Preparar features
    print("2. Preparando características para clustering...")
    X, guia_ids = preparar_features(df)
    print(f"   ✓ {X.shape[1]} características preparadas para {X.shape[0]} guías")
    print()

    # 3. Determinar número óptimo de clusters (método del codo simplificado)
    print("3. Determinando número óptimo de clusters...")
    n_samples = len(df)
    # Asegurar que no se pidan más clusters de los que se pueden tener
    n_clusters = min(4, max(2, n_samples // 3), n_samples - 1)  # Entre 2 y 4 clusters, pero no más que muestras-1
    print(f"   ✓ Usando {n_clusters} clusters (de {n_samples} muestras)")
    print()

    # 4. Aplicar K-means
    print("4. Aplicando algoritmo K-means...")
    try:
        kmeans, clusters, silhouette = aplicar_kmeans(X, n_clusters)
        print(f"   ✓ Clustering completado")
        if silhouette >= 0:
            print(f"   ✓ Coeficiente de Silueta: {silhouette:.4f}")
        else:
            print(f"   ⚠️  No se pudo calcular el coeficiente de Silueta")
        print()
    except ValueError as e:
        print(f"   ✗ Error: {e}")
        print("   ℹ️  Los datos pueden ser insuficientes o muy similares para clustering")
        return

    # 5. Interpretar resultados
    print("5. Interpretando clusters...")
    interpretaciones = interpretar_clusters(
        df, clusters, kmeans.cluster_centers_, n_clusters)

    for interp in interpretaciones:
        print(f"   {interp['nombre_cluster']}")
        print(f"      - Guías: {interp['estadisticas']['total_guias']}")
        print(
            f"      - Promedio prendas: {interp['estadisticas']['promedio_prendas']:.1f}")
        print(
            f"      - Promedio días: {interp['estadisticas']['promedio_dias']:.1f}")
    print()

    # 6. Guardar resultados
    print("6. Guardando resultados en la base de datos...")
    # Asegurar que guia_ids sean strings (pueden venir como numpy array)
    guia_ids_str = [str(gid) for gid in guia_ids]
    asignaciones = list(zip(guia_ids_str, [c + 1 for c in clusters]))
    print(f"   ℹ️  Preparando {len(asignaciones)} asignaciones de guías a clusters...")
    guardar_resultados_clustering(interpretaciones, asignaciones)
    print()

    # 7. Resumen final
    print("=" * 60)
    print("CLUSTERING COMPLETADO EXITOSAMENTE")
    print("=" * 60)
    print(f"Total de guías analizadas: {len(df)}")
    print(f"Clusters identificados: {n_clusters}")
    print(f"Calidad del clustering (Silueta): {silhouette:.4f}")
    print()
    print("Los resultados están disponibles en:")
    print("  - Tabla: clusters_resultados")
    print("  - Tabla: guias_clusters")
    print()

    return interpretaciones, asignaciones


if __name__ == "__main__":
    main()

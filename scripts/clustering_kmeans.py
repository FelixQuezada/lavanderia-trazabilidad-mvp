"""
Script de Clustering K-means para Análisis de Trazabilidad
Proyecto Lavandería - WET CLEANING PERÚ S.A.C.

Este script:
  1) Lee las guías cerradas desde MySQL
  2) Construye variables numéricas relevantes
  3) Ejecuta K-Means (forzado a k = 3 para la demo)
  4) Calcula promedios por cluster
  5) Guarda:
       - clusters_resultados
       - guias_clusters
"""

import pymysql
import pandas as pd
import numpy as np
import json
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

# ============================================================
# CONFIGURACIÓN DE BD
# ============================================================

DB_CONFIG = {
    "host":     "lavanderia-db.cufmegook5uu.us-east-1.rds.amazonaws.com",      # CAMBIA SI ES OTRO HOST
    "user":     "admin",           # TU USUARIO
    "password": "Admin1234!",     # TU PASSWORD
    "database": "sistema_trazabilidad_lavanderia",
    "port":     3306,
    "cursorclass": pymysql.cursors.DictCursor,
}


# ============================================================
# CONEXIÓN
# ============================================================

def conectar_bd():
    return pymysql.connect(**DB_CONFIG)


# ============================================================
# 1. OBTENER DATOS PARA CLUSTERING
# ============================================================

def obtener_datos_clustering(conn):
    """
    Lee guías desde la BD y construye variables numéricas.
    Solo toma guías en estados finales: entrega / despacho / empaquetado.
    """

    query = """
        SELECT 
            g.guia_id,
            g.hotel_id,
            h.categoria AS categoria_hotel,
            COALESCE(g.total_prendas, 0) AS total_prendas,
            COALESCE(g.prendas_a_despachar, g.total_prendas, 0) AS prendas_a_despachar,
            COALESCE(g.peso_total_kg, 0.0) AS peso_total_kg,
            GREATEST(0, DATEDIFF(
                COALESCE(g.fecha_entrega_real, NOW()),
                g.fecha_recepcion
            )) AS dias_procesamiento,
            COALESCE(COUNT(DISTINCT d.tipo_prenda), 0) AS tipos_prendas_diferentes,
            COALESCE(AVG(d.tiempo_procesamiento_min), 0.0) AS tiempo_promedio_min,
            COALESCE(SUM(CASE WHEN d.complejidad_prenda = 'alta' THEN 1 ELSE 0 END), 0) AS prendas_alta_complejidad,
            COALESCE(SUM(CASE WHEN d.estado_prenda <> 'optimo' THEN 1 ELSE 0 END), 0) AS prendas_con_incidencias
        FROM guias_maestras g
        INNER JOIN hoteles h ON g.hotel_id = h.hotel_id
        LEFT JOIN guia_detalles d ON g.guia_id = d.guia_id
        WHERE g.estado_actual IN ('entrega', 'despacho', 'empaquetado')
        GROUP BY 
            g.guia_id,
            g.hotel_id,
            h.categoria,
            g.total_prendas,
            g.prendas_a_despachar,
            g.peso_total_kg,
            g.fecha_recepcion,
            g.fecha_entrega_real
        HAVING COUNT(d.detalle_id) > 0
        ORDER BY g.guia_id
    """

    print("   Ejecutando consulta SQL...")
    try:
        # Crear una nueva conexión sin DictCursor para pd.read_sql
        # pd.read_sql funciona mejor con conexiones estándar
        conn_standard = pymysql.connect(
            host=DB_CONFIG['host'],
            user=DB_CONFIG['user'],
            password=DB_CONFIG['password'],
            database=DB_CONFIG['database'],
            port=DB_CONFIG['port']
        )
        
        df = pd.read_sql(query, conn_standard)
        conn_standard.close()
        
        print(f"   ✓ Consulta ejecutada exitosamente")
        
    except Exception as e:
        print(f"   ✗ Error al ejecutar consulta: {e}")
        import traceback
        traceback.print_exc()
        return pd.DataFrame()

    print(f"   ✓ {len(df)} guías encontradas para análisis")
    
    if len(df) == 0:
        print("   ⚠️  No se encontraron guías en estados finales (entrega, despacho, empaquetado)")
        return df

    print("\n=== DEBUG: PRIMERAS 5 FILAS DEL DATAFRAME ===")
    print(df.head())
    print("\n=== TIPOS DE DATOS ===")
    print(df.dtypes)
    print("\n=== VALORES ÚNICOS EN guia_id (primeros 3) ===")
    if 'guia_id' in df.columns:
        print(df['guia_id'].head(3).tolist())
    print()

    numeric_cols = [
        "total_prendas",
        "prendas_a_despachar",
        "peso_total_kg",
        "dias_procesamiento",
        "tipos_prendas_diferentes",
        "tiempo_promedio_min",
        "prendas_alta_complejidad",
        "prendas_con_incidencias",
    ]

    # Convertir a numérico de verdad
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
        else:
            print(f"⚠️  Columna {col} no encontrada en el DataFrame")
            df[col] = 0

    df[numeric_cols] = df[numeric_cols].fillna(0)
    df["dias_procesamiento"] = df["dias_procesamiento"].clip(lower=0, upper=30)

    print("=== ESTADÍSTICAS DE DATOS NUMÉRICOS ===")
    print(df[numeric_cols].describe())
    print()
    
    # Verificar que hay valores no cero
    print("=== VERIFICACIÓN: VALORES NO CERO ===")
    for col in numeric_cols:
        non_zero = (df[col] != 0).sum()
        print(f"   {col}: {non_zero}/{len(df)} valores no cero")
    print()

    return df


# ============================================================
# 2. PREPARAR FEATURES
# ============================================================

def preparar_features(df):
    numeric_cols = [
        "total_prendas",
        "prendas_a_despachar",
        "peso_total_kg",
        "dias_procesamiento",
        "tipos_prendas_diferentes",
        "tiempo_promedio_min",
        "prendas_alta_complejidad",
        "prendas_con_incidencias",
    ]

    X = df[numeric_cols].values
    guia_ids = df["guia_id"].tolist()
    return X, guia_ids, numeric_cols


# ============================================================
# 3. APLICAR K-MEANS (FORZADO k = 3)
# ============================================================

def aplicar_kmeans(df):
    print("2. Preparando datos para clustering...")

    X, guia_ids, feature_cols = preparar_features(df)

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    n_samples = X_scaled.shape[0]
    k = 3
    if n_samples < 3:
        k = max(1, n_samples)

    print(f"3. Ejecutando K-Means con k = {k} (forzado para demo)...")
    kmeans = KMeans(n_clusters=k, random_state=42, n_init="auto")
    labels = kmeans.fit_predict(X_scaled)

    df_result = df.copy()
    df_result["cluster"] = labels

    print("\n=== DISTRIBUCIÓN DE GUÍAS POR CLUSTER ===")
    print(df_result["cluster"].value_counts())
    print()

    print("=== DATOS CON CLUSTER ASIGNADO (DEBUG) ===")
    print(df_result[[
        "guia_id",
        "total_prendas",
        "prendas_a_despachar",
        "peso_total_kg",
        "dias_procesamiento",
        "tiempo_promedio_min",
        "prendas_alta_complejidad",
        "prendas_con_incidencias",
        "cluster"
    ]].to_string(index=False))
    print()

    return df_result, k


# ============================================================
# 4. INTERPRETAR CLUSTERS (SOLO PARA CONSOLA)
# ============================================================

def interpretar_clusters(df_result, n_clusters):
    print("4. Interpretando clusters...\n")
    interpretaciones = []

    for cluster_id, grupo in df_result.groupby("cluster"):
        info = {
            "cluster_id": int(cluster_id),
            "total_guias": int(len(grupo)),
            "promedio_total_prendas": float(grupo["total_prendas"].mean()),
            "promedio_prendas_a_despachar": float(grupo["prendas_a_despachar"].mean()) if "prendas_a_despachar" in grupo.columns else 0.0,
            "promedio_peso_total_kg": float(grupo["peso_total_kg"].mean()),
            "promedio_dias_procesamiento": float(grupo["dias_procesamiento"].mean()),
            "promedio_tiempo_promedio_min": float(grupo["tiempo_promedio_min"].mean()),
            "promedio_prendas_alta_complejidad": float(grupo["prendas_alta_complejidad"].mean()),
            "promedio_prendas_con_incidencias": float(grupo["prendas_con_incidencias"].mean()),
        }

        desc = f"Cluster {cluster_id}: "

        # Volumen
        if info["promedio_total_prendas"] > 80:
            desc += "cargas de alto volumen, "
        elif info["promedio_total_prendas"] < 30:
            desc += "cargas livianas, "
        else:
            desc += "cargas de volumen medio, "

        # Tiempo
        if info["promedio_dias_procesamiento"] <= 2:
            desc += "procesamiento rápido, "
        elif info["promedio_dias_procesamiento"] <= 4:
            desc += "procesamiento medio, "
        else:
            desc += "procesamiento lento, "

        # Complejidad
        if info["promedio_prendas_alta_complejidad"] >= 10:
            desc += "alta complejidad, "
        else:
            desc += "baja a media complejidad, "

        # Incidencias
        if info["promedio_prendas_con_incidencias"] >= 5:
            desc += "con incidencias relevantes."
        elif info["promedio_prendas_con_incidencias"] > 0:
            desc += "con algunas incidencias."
        else:
            desc += "sin incidencias relevantes."

        info["descripcion"] = desc
        interpretaciones.append(info)

        print(desc)
        print(f"  - Total de guías: {info['total_guias']}")
        print(f"  - Promedio prendas: {info['promedio_total_prendas']:.2f}")
        print(f"  - Promedio peso (kg): {info['promedio_peso_total_kg']:.2f}")
        print(f"  - Promedio días procesamiento: {info['promedio_dias_procesamiento']:.2f}")
        print()

    return interpretaciones


# ============================================================
# 5. GUARDAR RESULTADOS EN BD (USANDO df_result DIRECTO)
# ============================================================

def guardar_resultados_bd(conn, df_result):
    cursor = conn.cursor()

    print("5. Guardando resultados en BD...")

    # Limpiar datos anteriores pero mantener estructura de tablas
    cursor.execute("DELETE FROM guias_clusters")
    cursor.execute("DELETE FROM clusters_resultados")

    # Resumen por cluster desde df_result
    agg_dict = {
        "total_guias": ("guia_id", "count"),
        "promedio_total_prendas": ("total_prendas", "mean"),
        "promedio_peso_total_kg": ("peso_total_kg", "mean"),
        "promedio_dias_procesamiento": ("dias_procesamiento", "mean"),
        "promedio_tiempo_promedio_min": ("tiempo_promedio_min", "mean"),
        "promedio_prendas_alta_complejidad": ("prendas_alta_complejidad", "mean"),
        "promedio_prendas_con_incidencias": ("prendas_con_incidencias", "mean"),
    }
    
    # Agregar prendas_a_despachar si existe en el DataFrame
    if "prendas_a_despachar" in df_result.columns:
        agg_dict["promedio_prendas_a_despachar"] = ("prendas_a_despachar", "mean")
    
    resumen = (
        df_result
        .groupby("cluster")
        .agg(**agg_dict)
        .reset_index()
        .rename(columns={"cluster": "cluster_id"})
    )

    # Insertar resumen
    for _, row in resumen.iterrows():
        cluster_id = int(row["cluster_id"])

        desc = f"Cluster {cluster_id}: "

        if row["promedio_total_prendas"] > 80:
            desc += "cargas de alto volumen, "
        elif row["promedio_total_prendas"] < 30:
            desc += "cargas livianas, "
        else:
            desc += "cargas de volumen medio, "

        if row["promedio_dias_procesamiento"] <= 2:
            desc += "procesamiento rápido, "
        elif row["promedio_dias_procesamiento"] <= 4:
            desc += "procesamiento medio, "
        else:
            desc += "procesamiento lento, "

        if row["promedio_prendas_alta_complejidad"] >= 10:
            desc += "alta complejidad, "
        else:
            desc += "baja a media complejidad, "

        if row["promedio_prendas_con_incidencias"] >= 5:
            desc += "con incidencias relevantes."
        elif row["promedio_prendas_con_incidencias"] > 0:
            desc += "con algunas incidencias."
        else:
            desc += "sin incidencias relevantes."

        # Preparar características como JSON (estructura real de la tabla)
        caracteristicas = {
            "promedio_total_prendas": float(row["promedio_total_prendas"]),
            "promedio_prendas_a_despachar": float(row.get("promedio_prendas_a_despachar", row["promedio_total_prendas"])),
            "promedio_peso_total_kg": float(row["promedio_peso_total_kg"]),
            "promedio_dias_procesamiento": float(row["promedio_dias_procesamiento"]),
            "promedio_tiempo_promedio_min": float(row["promedio_tiempo_promedio_min"]),
            "promedio_prendas_alta_complejidad": float(row["promedio_prendas_alta_complejidad"]),
            "promedio_prendas_con_incidencias": float(row["promedio_prendas_con_incidencias"])
        }
        
        # Insertar usando la estructura real de la tabla (con JSON)
        cursor.execute("""
            INSERT INTO clusters_resultados (
                cluster_id,
                nombre_cluster,
                descripcion,
                caracteristicas,
                centroides,
                total_guias
            ) VALUES (%s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
                nombre_cluster = VALUES(nombre_cluster),
                descripcion = VALUES(descripcion),
                caracteristicas = VALUES(caracteristicas),
                centroides = VALUES(centroides),
                total_guias = VALUES(total_guias),
                fecha_calculo = NOW()
        """, (
            cluster_id,
            f"Cluster {cluster_id}",
            desc,
            json.dumps(caracteristicas),
            json.dumps([]),  # Centroides vacíos por ahora
            int(row["total_guias"])
        ))

    # Insertar asignaciones guía–cluster
    asignaciones_insertadas = 0
    asignaciones_omitidas = 0
    
    for _, row in df_result.iterrows():
        try:
            guia_id_str = str(row["guia_id"]).strip()
            cluster_id_int = int(row["cluster"])
            
            # Verificar que la guía existe antes de insertar
            cursor.execute("SELECT guia_id FROM guias_maestras WHERE guia_id = %s", (guia_id_str,))
            if cursor.fetchone():
                # Eliminar asignación anterior si existe (para evitar duplicados)
                cursor.execute("DELETE FROM guias_clusters WHERE guia_id = %s", (guia_id_str,))
                # Insertar nueva asignación
                cursor.execute("""
                    INSERT INTO guias_clusters (guia_id, cluster_id, fecha_asignacion)
                    VALUES (%s, %s, NOW())
                """, (guia_id_str, cluster_id_int))
                asignaciones_insertadas += 1
            else:
                asignaciones_omitidas += 1
                if asignaciones_omitidas <= 5:  # Solo mostrar los primeros 5
                    print(f"⚠️  Guía {guia_id_str} no encontrada, omitiendo...")
        except Exception as e:
            asignaciones_omitidas += 1
            print(f"⚠️  Error al insertar asignación para guía {guia_id_str}: {e}")
    
    print(f"   ✓ {asignaciones_insertadas} asignaciones guardadas")
    if asignaciones_omitidas > 0:
        print(f"   ⚠️  {asignaciones_omitidas} asignaciones omitidas")

    conn.commit()
    cursor.close()
    print("Resultados de clustering guardados en la base de datos.")


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 60)
    print("SISTEMA DE CLUSTERING K-MEANS - TRAZABILIDAD LAVANDERÍA")
    print("=" * 60)
    print()

    conn = conectar_bd()
    try:
        df = obtener_datos_clustering(conn)

        if len(df) < 3:
            print("⚠️ Se necesitan al menos 3 guías para aplicar clustering.")
            return

        print("2. Aplicando K-Means...")
        df_result, k = aplicar_kmeans(df)

        print("3. Interpretando resultados...")
        interpretar_clusters(df_result, k)

        print("4. Guardando resultados en BD...")
        guardar_resultados_bd(conn, df_result)

        print("\n=== RESUMEN GENERAL ===")
        print(f"Total de guías analizadas: {len(df)}")
        print(f"Clusters identificados (forzados): {k}")
        print("Resultados guardados en: clusters_resultados y guias_clusters")

    finally:
        conn.close()
        print("Conexión cerrada.")


if __name__ == "__main__":
    main()

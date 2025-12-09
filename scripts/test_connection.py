"""
Script de prueba de conexión a la base de datos
Útil para verificar que la configuración es correcta antes de ejecutar el clustering
"""

import pymysql
import os

# Configuración de base de datos
DB_CONFIG = {
    'host': os.environ.get('DB_HOST', 'localhost'),
    'user': os.environ.get('DB_USER', 'admin'),
    'password': os.environ.get('DB_PASSWORD', ''),
    'database': os.environ.get('DB_NAME', 'sistema_trazabilidad_lavanderia'),
    'port': int(os.environ.get('DB_PORT', 3306))
}


def test_connection():
    """
    Prueba la conexión a la base de datos y muestra información básica
    """
    try:
        print("=" * 60)
        print("PRUEBA DE CONEXIÓN A BASE DE DATOS")
        print("=" * 60)
        print()
        print(f"Conectando a: {DB_CONFIG['host']}:{DB_CONFIG['port']}")
        print(f"Base de datos: {DB_CONFIG['database']}")
        print(f"Usuario: {DB_CONFIG['user']}")
        print()

        connection = pymysql.connect(
            **DB_CONFIG, cursorclass=pymysql.cursors.DictCursor)

        try:
            with connection.cursor() as cursor:
                # Verificar que la base de datos existe
                cursor.execute("SELECT DATABASE() as db")
                result = cursor.fetchone()
                print(f"✓ Conectado a base de datos: {result['db']}")

                # Contar tablas
                cursor.execute("SHOW TABLES")
                tables = cursor.fetchall()
                print(f"✓ Tablas encontradas: {len(tables)}")
                for table in tables:
                    print(f"  - {list(table.values())[0]}")

                print()

                # Contar registros en tablas principales
                print("Registros en tablas principales:")
                cursor.execute("SELECT COUNT(*) as total FROM hoteles")
                hoteles = cursor.fetchone()['total']
                print(f"  - Hoteles: {hoteles}")

                cursor.execute("SELECT COUNT(*) as total FROM guias_maestras")
                guias = cursor.fetchone()['total']
                print(f"  - Guías: {guias}")

                cursor.execute("SELECT COUNT(*) as total FROM guia_detalles")
                detalles = cursor.fetchone()['total']
                print(f"  - Detalles de prendas: {detalles}")

                cursor.execute(
                    "SELECT COUNT(*) as total FROM eventos_trazabilidad")
                eventos = cursor.fetchone()['total']
                print(f"  - Eventos de trazabilidad: {eventos}")

                cursor.execute(
                    "SELECT COUNT(*) as total FROM clusters_resultados")
                clusters = cursor.fetchone()['total']
                print(f"  - Clusters: {clusters}")

                print()
                print("=" * 60)
                print("✓ CONEXIÓN EXITOSA - Base de datos lista para usar")
                print("=" * 60)

        finally:
            connection.close()

    except pymysql.Error as e:
        print()
        print("=" * 60)
        print("✗ ERROR DE CONEXIÓN")
        print("=" * 60)
        print(f"Error: {e}")
        print()
        print("Verifica:")
        print("  1. Que el servidor MySQL esté corriendo")
        print("  2. Que las credenciales sean correctas")
        print("  3. Que la base de datos exista")
        print("  4. Que el usuario tenga permisos")
        print("  5. Que el puerto sea accesible")

    except Exception as e:
        print()
        print("=" * 60)
        print("✗ ERROR INESPERADO")
        print("=" * 60)
        print(f"Error: {e}")


if __name__ == "__main__":
    test_connection()

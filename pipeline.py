"""
Pipeline completo de CosechaIA — ejecuta todas las etapas en orden.

Uso:
    python pipeline.py             # ENA 2022 (default)
    python pipeline.py --anio 2019
    python pipeline.py --skip-build  # usa dataset ya guardado
"""
import argparse
import pickle
import sys
from pathlib import Path

import pandas as pd

# Asegura que src/ sea importable desde cualquier directorio
sys.path.insert(0, str(Path(__file__).parent))

from ml.config import DATA_PROCESADO
from ml.data.integracion import guardar_dataset_maestro
from ml.features.ingenieria import agregar_feature_zona_riesgo, preparar_features
from ml.models.entrenamiento import comparar_modelos, dividir_datos, entrenar
from ml.models.evaluacion import reporte_completo


def main(anio: int = 2022, skip_build: bool = False) -> None:
    print(f"\n{'='*55}")
    print(f"  CosechaIA — Pipeline ML  |  ENA {anio}")
    print(f"{'='*55}\n")

    # 1. Dataset maestro
    ruta_maestro = DATA_PROCESADO / f"dataset_maestro_{anio}.csv"
    if skip_build and ruta_maestro.exists():
        print(f"[1/4] Cargando dataset existente: {ruta_maestro}")
        df = pd.read_csv(ruta_maestro, low_memory=False)
    else:
        print("[1/4] Construyendo dataset maestro...")
        ruta_maestro = guardar_dataset_maestro(anio)
        df = pd.read_csv(ruta_maestro, low_memory=False)

    # 2. Ingeniería de features
    print("\n[2/4] Preparando features...")
    df = agregar_feature_zona_riesgo(df)
    X, y = preparar_features(df)
    pos = int(y.sum())
    print(f"  {X.shape[1]} features | {len(X):,} UAs | {pos:,} positivos ({y.mean()*100:.1f}%)")

    # 3. Comparación de modelos
    print("\n[3/4] Comparando modelos (5-fold CV, AUC-ROC)...")
    resultados = comparar_modelos(X, y)
    mejor = resultados.iloc[0]["modelo"]
    print(f"\n  Mejor modelo: {mejor}  (AUC-ROC {resultados.iloc[0]['auc_roc_media']:.4f})")

    # 4. Entrenar y evaluar mejor modelo
    print(f"\n[4/4] Entrenando {mejor} en split 80/20...")
    X_train, X_test, y_train, y_test = dividir_datos(X, y)
    modelo = entrenar(X_train, y_train, mejor)
    metricas = reporte_completo(modelo, X_test, y_test)

    # Guardar modelo
    ruta_modelo = DATA_PROCESADO / f"modelo_{mejor.lower().replace(' ', '_')}_{anio}.pkl"
    DATA_PROCESADO.mkdir(parents=True, exist_ok=True)
    with open(ruta_modelo, "wb") as f:
        pickle.dump({
            "modelo": modelo,
            "features": list(X.columns),
            "auc_roc": metricas["auc_roc"],
            "anio": anio,
        }, f)

    print(f"\n{'='*55}")
    print(f"  Modelo guardado: {ruta_modelo.name}")
    print(f"  AUC-ROC (test): {metricas['auc_roc']:.4f}")
    print(f"{'='*55}\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Pipeline CosechaIA")
    parser.add_argument("--anio",       type=int,  default=2022)
    parser.add_argument("--skip-build", action="store_true",
                        help="Omite reconstruir el dataset si ya existe")
    args = parser.parse_args()
    main(anio=args.anio, skip_build=args.skip_build)

"""
Entrenamiento y comparación de modelos ML para predicción de pérdida de cosecha.
"""
import pandas as pd
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

from ml.config import SEMILLA, TEST_SIZE, CV_FOLDS, RATIO_DESBALANCE


def _construir_modelos() -> dict:
    return {
        "Regresion Logistica": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(
                max_iter=1000, random_state=SEMILLA,
                class_weight="balanced",
            )),
        ]),
        "Random Forest": RandomForestClassifier(
            n_estimators=200, random_state=SEMILLA,
            class_weight="balanced",
        ),
        "XGBoost": XGBClassifier(
            n_estimators=300, learning_rate=0.05, max_depth=5,
            random_state=SEMILLA, eval_metric="logloss", verbosity=0,
            scale_pos_weight=RATIO_DESBALANCE,
        ),
        "SVM": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", SVC(
                probability=True, random_state=SEMILLA,
                class_weight="balanced",
            )),
        ]),
    }


def dividir_datos(
    X: pd.DataFrame,
    y: pd.Series,
    test_size: float = TEST_SIZE,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    return train_test_split(X, y, test_size=test_size, random_state=SEMILLA, stratify=y)


def comparar_modelos(
    X: pd.DataFrame,
    y: pd.Series,
    cv: int = CV_FOLDS,
) -> pd.DataFrame:
    """
    Evalúa todos los modelos con validación cruzada estratificada.
    Devuelve DataFrame con AUC-ROC por modelo, ordenado de mayor a menor.
    """
    modelos = _construir_modelos()
    skf = StratifiedKFold(n_splits=cv, shuffle=True, random_state=SEMILLA)
    resultados = []

    for nombre, modelo in modelos.items():
        scores = cross_val_score(modelo, X, y, cv=skf, scoring="roc_auc", n_jobs=-1)
        resultados.append({
            "modelo": nombre,
            "auc_roc_media": round(scores.mean(), 4),
            "auc_roc_std":   round(scores.std(), 4),
        })
        print(f"  {nombre:25s}  AUC-ROC {scores.mean():.4f} ± {scores.std():.4f}")

    return (
        pd.DataFrame(resultados)
        .sort_values("auc_roc_media", ascending=False)
        .reset_index(drop=True)
    )


def entrenar(
    X_train: pd.DataFrame,
    y_train: pd.Series,
    nombre: str,
):
    """Instancia, entrena y devuelve el modelo indicado."""
    modelos = _construir_modelos()
    if nombre not in modelos:
        raise ValueError(f"Modelo '{nombre}' no reconocido. Opciones: {list(modelos)}")
    modelo = modelos[nombre]
    modelo.fit(X_train, y_train)
    return modelo

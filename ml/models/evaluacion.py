"""
Evaluación y visualización de métricas del modelo de pérdida de cosecha.
"""
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.metrics import (
    classification_report,
    roc_auc_score,
    roc_curve,
    confusion_matrix,
    ConfusionMatrixDisplay,
)

ETIQUETAS = ["Sin pérdida", "Con pérdida"]


def reporte_completo(modelo, X_test: pd.DataFrame, y_test: pd.Series) -> dict:
    """Imprime métricas y devuelve dict con auc_roc, y_pred, y_prob."""
    y_pred = modelo.predict(X_test)
    y_prob = modelo.predict_proba(X_test)[:, 1]
    auc = roc_auc_score(y_test, y_prob)

    print(f"\nAUC-ROC: {auc:.4f}")
    print(classification_report(y_test, y_pred, target_names=ETIQUETAS))

    return {"auc_roc": auc, "y_pred": y_pred, "y_prob": y_prob}


def graficar_roc(modelo, X_test: pd.DataFrame, y_test: pd.Series, titulo: str = "Curva ROC"):
    y_prob = modelo.predict_proba(X_test)[:, 1]
    fpr, tpr, _ = roc_curve(y_test, y_prob)
    auc = roc_auc_score(y_test, y_prob)

    fig, ax = plt.subplots(figsize=(6, 5))
    ax.plot(fpr, tpr, lw=2, color="#2e7d32", label=f"AUC = {auc:.3f}")
    ax.plot([0, 1], [0, 1], "k--", lw=1)
    ax.set_xlabel("Tasa de Falsos Positivos")
    ax.set_ylabel("Tasa de Verdaderos Positivos")
    ax.set_title(titulo)
    ax.legend()
    plt.tight_layout()
    return fig


def graficar_importancia(modelo, feature_names: list[str], top_n: int = 15):
    """Grafica importancia de features (solo para modelos basados en árboles)."""
    clf = modelo
    if hasattr(modelo, "named_steps"):
        clf = modelo.named_steps.get("clf", modelo)

    if not hasattr(clf, "feature_importances_"):
        print(f"'{type(clf).__name__}' no expone feature_importances_.")
        return None

    serie = (
        pd.Series(clf.feature_importances_, index=feature_names)
        .nlargest(top_n)
        .sort_values()
    )
    fig, ax = plt.subplots(figsize=(8, 5))
    serie.plot(kind="barh", ax=ax, color="#558b2f")
    ax.set_title(f"Top {top_n} features más importantes")
    ax.set_xlabel("Importancia")
    plt.tight_layout()
    return fig


def graficar_matriz_confusion(modelo, X_test: pd.DataFrame, y_test: pd.Series):
    y_pred = modelo.predict(X_test)
    cm = confusion_matrix(y_test, y_pred)
    fig, ax = plt.subplots(figsize=(5, 4))
    ConfusionMatrixDisplay(cm, display_labels=ETIQUETAS).plot(ax=ax, cmap="Greens")
    ax.set_title("Matriz de Confusión")
    plt.tight_layout()
    return fig

# COS-72: Justificacion tecnica del modelo principal

**Proyecto:** CosechaIA - Prediccion de riesgo de perdida de cosecha
**Universidad:** UTP - Ingenieria de Sistemas - 2026
**Fuente de datos:** ENA 2019 + ENA 2022 (INEI)
**Dataset combinado:** 59,848 unidades agropecuarias

---

## 1. Comparativa de modelos (5-Fold CV Estratificado)

| Modelo | AUC-ROC | Desv. Est. | Costo comp. | Interpretabilidad |
|---|---|---|---|---|
| **XGBoost** (seleccionado) | 0.754 | +/-0.018 | Moderado | Media-Alta (SHAP) |
| Random Forest | 0.734 | +/-0.014 | Alto | Media |
| SVM | 0.710 | +/-0.013 | Alto | Baja |
| Regresion Logistica | 0.697 | +/-0.007 | Bajo | Alta |

## 2. Justificacion de XGBoost

- **Mayor AUC-ROC:** 0.754 +/- 0.018 con dataset ENA 2019+2022
- **Desbalance:** scale_pos_weight=19 (desbalance 1:19)
- **Datos faltantes:** manejo nativo (P229A_* ausentes en ENA 2019 -> imputacion con mediana)
- **Interpretabilidad:** compatible con SHAP para explicabilidad institucional

## 3. Configuracion final

```python
XGBClassifier(n_estimators=300, learning_rate=0.05, max_depth=5,
              random_state=42, scale_pos_weight=19)
```

## 4. Dataset utilizado

| Encuesta | UAs | Positivos | Tasa perdida |
|---|---|---|---|
| ENA 2022 | 30,293 | 1,603 | 5.3% |
| ENA 2019 | 29,555 | 1,380 | 4.7% |
| **Total** | **59,848** | **2,983** | **5.0%** |

---
*Generado automaticamente - CosechaIA - UTP 2026*

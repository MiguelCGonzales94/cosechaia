# CosechaIA — Modelo Predictivo de Riesgo de Pérdida de Cosecha

Modelo de aprendizaje automático para estimar el riesgo de pérdida de cosecha en pequeños productores rurales del Perú, usando datos de la ENA 2022/2019 y registros climáticos del SENAMHI.

**Universidad Tecnológica del Perú** · Escuela Profesional de Ingeniería de Sistemas e Informática · Innovación y Transformación Digital

---

## Descripción

CosechaIA integra información agropecuaria (ENA 2022 y ENA 2019) con datos climáticos (SENAMHI) para construir un modelo predictivo que identifique qué productores presentan mayor probabilidad de pérdida de cosecha según su perfil productivo, territorial y climático.

El objetivo es transformar datos públicos dispersos en una herramienta de alerta temprana y priorización de intervenciones públicas, pasando de una gestión reactiva a una preventiva y basada en evidencia.

---

## Arquitectura

CosechaIA es un **monorepo de 3 capas**:

```
ENA 2022/2019 ──► [ ml/ ] entrena ──► modelo.pkl ──► [ backend/ ] API REST ──► [ frontend/ ] dashboard
```

```
cosechaia/
├── ml/                            # Capa de ciencia de datos (entrenamiento)
│   ├── config.py                  # Rutas, parámetros, semillas (fuente de verdad)
│   ├── data/                      # cargador.py · integracion.py
│   ├── features/                  # ingenieria.py
│   └── models/                    # entrenamiento.py · evaluacion.py
│
├── backend/                       # API FastAPI que sirve el modelo
│   └── app/
│       ├── core/                  # config · database (MySQL) · logging · exceptions
│       ├── models/                # SQLAlchemy (tabla predicciones)
│       ├── schemas/               # Pydantic (PerfilProductor + respuestas)
│       ├── services/predictor.py  # Carga modelo + dataset; inferencia
│       ├── routers/               # estadisticas.py · prediccion.py
│       └── main.py
│
├── frontend/                      # Dashboard React (Vite + Tailwind + Recharts + Leaflet)
│   └── src/
│       ├── api/client.js
│       ├── lib/riesgo.js          # Lógica compartida de niveles/colores
│       ├── data/                  # GeoJSON departamental del Perú
│       ├── components/            # Navbar · KpiCard · NivelBadge · MapaPeru · LeyendaMapa
│       └── pages/                 # Dashboard · MapaRiesgo · Simulador
│
├── data/
│   ├── Informacion publica/       # Datos brutos ENA 2019 (701) y 2022 (844)
│   ├── Data_limpia/               # CSVs limpios (caracteristicas/cosechada/costos/perdida)
│   ├── procesado/                 # Dataset maestro + modelo entrenado (.pkl)
│   └── senamhi/                   # Datos climáticos SENAMHI (pendiente)
│
├── notebooks/                     # 01_eda · 02_integracion · 03_features · 04_modelado
├── tests/                         # Tests del ML (pytest)
├── pipeline.py                    # Pipeline ML de extremo a extremo
├── requirements.txt
└── README.md
```

## Ejecución

```bash
# 1) Entrenar el modelo
pip install -r requirements.txt
python pipeline.py

# 2) Backend (http://localhost:8000 · Swagger en /docs)
cd backend && pip install -r requirements.txt
uvicorn app.main:aplicacion --reload --port 8000

# 3) Frontend (http://localhost:5173)
cd frontend && npm install && npm run dev
```

> **MySQL (Laragon) es opcional.** El backend arranca y sirve predicciones sin base de datos;
> MySQL solo persiste el historial del simulador. Para activarlo: inicia Laragon y crea la BD `cosechaia`.

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET`  | `/api/v1/resumen` | KPIs generales y distribución de riesgo |
| `GET`  | `/api/v1/departamentos` | Riesgo agregado por departamento |
| `GET`  | `/api/v1/features` | Importancia de las variables del modelo |
| `POST` | `/api/v1/predecir` | Predice el riesgo para un perfil de productor |

---

## Fuentes de Datos

### ENA 2022 (primaria) y ENA 2019 (complementaria)

| Módulo | Contenido | Archivo limpio |
|--------|-----------|----------------|
| Características UA (Cap 100) | Perfil del productor, acceso a riego, fertilizantes | `caracteristicas/` |
| Superficie cosechada (Cap 200ab) | Cultivos, producción, superficie | `cosechada/` |
| Pérdida total (Cap 200b_1) | **Variable objetivo** — tipo y superficie perdida | `perdida/` |
| Costos de producción (Cap 200e) | Inversión por cultivo | `costos/` |

**Variable objetivo** (`perdida/`): columnas `P224E_1` a `P224E_7` indican la causa de pérdida (sequía, helada, lluvia intensa, plaga, etc.); `P224D_SUP_1` es la superficie perdida.

### SENAMHI
Datos climáticos de estaciones meteorológicas (temperatura, precipitación) para cruzar con la ubicación geográfica de las UAs por departamento/provincia/distrito.

---

## Pipeline ML

```
ENA 2022/2019   ──┐
                  ├──► Integración ──► Feature Engineering ──► Modelo ──► Predicción de riesgo
SENAMHI clima  ──┘
```

**Algoritmos a comparar:** Random Forest, XGBoost, Regresión Logística, SVM  
**Métricas:** AUC-ROC, Precision, Recall, F1  
**Foco geográfico:** cobertura nacional; énfasis en zonas andinas (Cajamarca, Puno)

---

## Equipo

| Integrante | Código |
|------------|--------|
| Ballarta Martinez, Leninn Herlyne | U22320617 |
| Cuadros Gonzales, Miguel Antonio | U19216555 |
| Elias Velasquez, Alexandra Isabel | U21301295 |
| Guillermo Laura, Maycol | U18213453 |
| Huayta Torres, Sergio Saúl | U22209705 |
| Loyaga Lápiz, Kevin | U23252108 |
| Monroy Cisa, Marleni Katherine | U24269368 |
| Nina Chong, Andrea Estefania | U20203306 |
| Olaechea Ramos, Josseline Siboney | U22314157 |
| Osores Reyna, Edgar Brayan | U22237762 |
| Rojas Salazar, Manuel Alberto | U22314157 |

**Docente:** Mg. Castillo Galdo, Renato David

---

## Documentación

- [Avance del Proyecto](docs/AvanceGrupo2%20(1)%20(1).docx)
- [Metodología Híbrida](docs/Metodolog%C3%ADa%20del%20Proyecto%20Enfoque%20H%C3%ADbrido.pptx)

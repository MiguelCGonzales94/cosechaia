# CosechaIA — Contexto para Claude Code

## Qué es este proyecto

Modelo predictivo de riesgo de pérdida de cosecha para pequeños productores rurales del Perú.
Proyecto académico UTP (Ingeniería de Sistemas) — entrega final **09/06/2026**.

- **Tipo:** ciencia de datos / ML supervisado (clasificación binaria)
- **Datos:** ENA 2022 + ENA 2019 (INEI), SENAMHI, MIDAGRI
- **Variable objetivo:** `tuvo_perdida` (1 = reportó pérdida total de al menos un cultivo)

## Arquitectura (monorepo de 3 capas)

```
ml/        → entrenamiento del modelo (Python/scikit-learn)
backend/   → API FastAPI que sirve el modelo (sin requerir MySQL para inferencia)
frontend/  → dashboard React (Vite + Tailwind + Recharts)
```

## Cómo correr el proyecto

```bash
# ── 1. Entrenar el modelo (genera data/procesado/) ──
pip install -r requirements.txt
python pipeline.py                 # completo
python pipeline.py --skip-build    # reutiliza dataset existente
python pipeline.py --anio 2019     # otro año
pytest                             # tests del ML

# ── 2. Backend FastAPI (puerto 8000) ──
cd backend
pip install -r requirements.txt
uvicorn app.main:aplicacion --reload --port 8000
# Swagger: http://localhost:8000/docs

# ── 3. Frontend React (puerto 5173) ──
cd frontend
npm install
npm run dev
# App: http://localhost:5173  (Vite hace proxy de /api → :8000)
```

MySQL (Laragon) es **opcional**: el backend arranca y sirve predicciones sin él;
solo se usa para persistir el historial del simulador en la tabla `predicciones`.

## Estructura clave

```
ml/                          # ← (antes src/) capa de ciencia de datos
├── config.py                #   ÚNICA fuente de verdad: rutas, parámetros, semillas
├── data/{cargador,integracion}.py
├── features/ingenieria.py   #   preparar_features() → (X, y)
└── models/{entrenamiento,evaluacion}.py

backend/app/                 # ← API FastAPI
├── core/                    #   config · database (MySQL) · logging · exceptions
├── models/prediccion.py     #   SQLAlchemy: tabla `predicciones`
├── schemas/prediccion.py    #   Pydantic: PerfilProductor + respuestas
├── services/predictor.py    #   carga modelo + dataset; resumen/departamentos/predecir
├── routers/{estadisticas,prediccion}.py
└── main.py

frontend/src/                # ← React (Vite + Tailwind + Recharts + Leaflet)
├── api/client.js            #   fetch a /api/v1/*
├── lib/riesgo.js            #   nivelDeProb / colorDeProb / pct (lógica compartida)
├── data/peru_departamentos.json  # GeoJSON departamental (fuente: juaneladio/peru-geojson)
├── components/{Navbar,KpiCard,NivelBadge,MapaPeru,LeyendaMapa}.jsx
└── pages/{Dashboard,MapaRiesgo,Simulador,Suscriptores,Configuracion}.jsx

whatsapp-worker/             # ← Microservicio Node + Baileys (envío de WhatsApp)
└── src/{index,sessionManager}.js · routes/{messages,sessions}.js · middleware/auth.js
```

El **mapa coroplético** (`MapaPeru.jsx`) usa react-leaflet: une cada departamento del
GeoJSON con la API por nombre (`NOMBDEP` ↔ `departamento`) y lo colorea por `prob_media`.

## Endpoints API

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/v1/resumen` | KPIs + distribución de riesgo |
| GET | `/api/v1/departamentos` | Riesgo agregado por departamento |
| GET | `/api/v1/features` | Importancia de variables |
| POST | `/api/v1/predecir` | Predice riesgo para un perfil (simulador) |
| GET/POST | `/api/v1/dispositivo[...]` | Estado/conectar/qr/reconectar del número emisor |
| GET/POST/DELETE | `/api/v1/suscriptores` | CRUD de suscriptores |
| POST | `/api/v1/alertas/evaluar` | Evalúa y envía alertas (`?solo_simular=true` para no enviar) |
| GET | `/api/v1/alertas` | Historial de alertas enviadas |

## Sistema de alerta temprana

```
Suscriptor (perfil+teléfono) → modelo (riesgo) + clima (Open-Meteo) → WhatsApp (Baileys)
```

- **Clima:** `python -m ml.data.clima` descarga pronóstico 7 días por departamento a
  `data/senamhi/clima_alertas.csv`. Fuente: **Open-Meteo** (no SENAMHI oficial — citar así).
  Banderas: helada (≤2°C), lluvia intensa (≥25mm/día), sequía (<1mm/semana).
- **Motor** (`backend/app/services/alertas.py`): por cada suscriptor activo predice riesgo +
  cruza con el clima de su departamento; si nivel Alto/Medio o hay evento climático → envía WhatsApp.
- **whatsapp-worker/** (Node + Baileys): microservicio que mantiene la sesión de WhatsApp.
  Auth por cabecera `X-Internal-Key` (debe coincidir con `CLAVE_API_WHATSAPP_WORKER` del backend).
  Patrón reutilizado del proyecto Felicita.
- **Frontend:** página `Configuracion` (vincular número emisor por QR) y `Suscriptores`
  (registrar productores + evaluar/enviar alertas).

### Puesta en marcha del worker
```bash
# Crear la BD en MySQL/Laragon (una vez)
#   CREATE DATABASE cosechaia CHARACTER SET utf8mb4;

cd whatsapp-worker
cp .env.example .env        # poner INTERNAL_API_KEY = CLAVE_API_WHATSAPP_WORKER del backend
npm install && npm run dev  # puerto 3001
# Luego: frontend → Configuración → Conectar dispositivo → escanear QR
```

## Decisiones de diseño importantes

- **`ml/config.py` es la única fuente de verdad** para rutas y parámetros del ML. El backend tiene su propia config en `backend/app/core/config.py`. Nunca hardcodear paths.
- **El backend NO importa el paquete `ml/`**: el servicio predictor lee el orden de features desde el propio `.pkl` y reproduce el preprocesamiento. Mantiene las capas desacopladas.
- **Semilla fija `SEMILLA = 42`** en todos los split y modelos para reproducibilidad.
- **Desbalance de clases 1:18** — usar siempre `class_weight='balanced'` o `scale_pos_weight`. La métrica principal es **AUC-ROC**, no accuracy.
- **Clave de join** entre módulos ENA: `CONGLOMERADO + NSELUA + UA`.
- `01_Cap100_1.csv` = **1 fila por UA** (características del productor) — esta es la base del dataset maestro.
- `Perdida_ENA_2022.csv` tiene múltiples filas por UA (un registro por cultivo perdido) → **siempre agregar antes del join**.
- Los archivos `.pkl` y `data/procesado/` están en `.gitignore` — son outputs reproducibles.

## Resultados actuales (ENA 2022)

| Modelo | AUC-ROC CV |
|--------|-----------|
| XGBoost | 0.750 ± 0.010 |
| Random Forest | 0.734 ± 0.014 |
| SVM | 0.710 ± 0.013 |
| Regresión Logística | 0.697 ± 0.007 |

## Pendiente

- Datos SENAMHI → `data/senamhi/` (vacío actualmente)
- Optimización hiperparámetros con GridSearchCV
- Análisis SHAP para interpretabilidad
- App Streamlit para visualización de resultados

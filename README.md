# 🌾 COSECHAIA - Plataforma de Alerta Temprana Agrícola

Sistema integral de alerta temprana agrícola con datos CSV SENAMHI para campesinos y productores de zonas rurales del Perú.

## 📋 Descripción

**COSECHAIA** proporciona alertas oportunas sobre eventos climáticos adversos usando datos meteorológicos del Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI):

- ❄️ Heladas
- 🌧️ Lluvias intensas
- 🏜️ Sequías
- 🌡️ Estrés térmico
- 🧊 Granizadas (registro manual)
- 💰 Oportunidades de mercado (precios agrícolas)

## 🛠️ Stack Técnico

### Backend
- **Python 3.11+** con FastAPI
- **PostgreSQL 15+** para datos
- **Redis** para cachés y colas
- **SQLAlchemy 2.0** async
- **Alembic** para migraciones

### Microservicio WhatsApp
- **Node.js 20+** con Express
- **whatsapp-web.js** para integración
- **Socket.io** para comunicación en tiempo real

### Frontend
- **React 18** con Vite
- **TailwindCSS** para estilos
- **Leaflet** para mapas
- **Recharts** para gráficas

### DevOps
- **Docker & Docker Compose**
- **pytest** para tests
- **CI/CD** con GitHub Actions

## 📁 Estructura del Proyecto

```
cosechaia/
├── backend/              # API FastAPI
│   ├── app/
│   │   ├── models/       # Modelos SQLAlchemy
│   │   ├── schemas/      # Esquemas Pydantic
│   │   ├── routers/      # Endpoints FastAPI
│   │   ├── services/     # Lógica de negocio
│   │   ├── tasks/        # Tareas asincrónicas
│   │   ├── utils/        # Utilidades
│   │   └── main.py       # Punto de entrada
│   ├── alembic/          # Migraciones
│   ├── tests/            # Tests unitarios e integración
│   └── requirements.txt
│
├── whatsapp-worker/      # Microservicio WhatsApp
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.js
│   └── package.json
│
├── frontend/             # Aplicación React
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   └── package.json
│
├── data/                 # Datos y uploads
│   ├── senamhi/
│   ├── uploads/
│   └── plantillas/
│
├── docs/                 # Documentación
├── docker-compose.yml
└── README.md
```

## 🚀 Inicio Rápido

### Requisitos Previos
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+
- Redis
- Docker & Docker Compose

### Instalación Local

1. **Clonar repositorio**
```bash
cd C:\Users\Miguel\Documents\Proyectos\cosechaia
```

2. **Configurar backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

3. **Ejecutar backend**
```bash
uvicorn app.main:aplicacion --reload --host 0.0.0.0 --port 8000
```

La API estará disponible en: **http://localhost:8000**

Swagger: **http://localhost:8000/docs**

## 📊 Base de Datos

### Modelos Principales
- **Usuarios**: Campesinos y administradores
- **Parcelas**: Terrenos con cultivos
- **Estaciones Meteorológicas**: Datos de SENAMHI
- **Observaciones Meteorológicas**: Registros horarios
- **Alertas**: Alertas generadas por el motor
- **Dispositivos WhatsApp**: Para envío de mensajes

### Migrar Base de Datos
```bash
# Crear migraciones
alembic revision --autogenerate -m "descripción"

# Aplicar migraciones
alembic upgrade head
```

## 🔌 API REST

### Endpoints Principales

```
POST   /api/v1/auth/registro          # Registro de usuario
POST   /api/v1/auth/login             # Login
GET    /api/v1/campesinos             # Listar campesinos
POST   /api/v1/campesinos             # Crear campesino
GET    /api/v1/parcelas               # Listar parcelas
POST   /api/v1/parcelas               # Crear parcela
POST   /api/v1/senamhi/importar-csv   # Importar CSV SENAMHI
GET    /api/v1/meteorologia/parcela/{id} # Datos meteorológicos
POST   /api/v1/alertas/evaluar/{id}   # Evaluar alertas
GET    /health                         # Estado del sistema
```

## 🧪 Tests

```bash
# Ejecutar todos los tests
pytest

# Tests con cobertura
pytest --cov=app --cov-report=html

# Tests específicos
pytest tests/unit/ -v
pytest tests/integration/ -v
```

## 🐳 Docker

```bash
# Construir y ejecutar con Docker Compose
docker-compose up --build

# Acceder a PostgreSQL
docker-compose exec db psql -U usuario -d cosechaia

# Ver logs
docker-compose logs -f backend
docker-compose logs -f whatsapp-worker
```

## 📝 Validaciones

### Usuario
- DNI: 8 dígitos numéricos peruanos
- Teléfono: formato +51 + 9 dígitos

### Parcela
- Latitud: -18.5 a 0.0
- Longitud: -81.5 a -68.5

### SENAMHI
- Temperatura, humedad, precipitación: validación de rangos
- Evita duplicados de observaciones

## 🚨 Manejo de Errores

Respuestas estándar:
```json
{
  "error": {
    "codigo": "CODIGO_ERROR",
    "mensaje": "Descripción clara del error",
    "detalles": {},
    "timestamp": "2026-05-14T10:30:00Z"
  }
}
```

## 🔐 Seguridad

- JWT con expiración de 1 hora
- Passwords hasheados con bcrypt
- Rate limiting: 100 req/min
- CORS configurado para frontend
- Validación de tipos de archivo
- Variables sensibles en .env

## 📚 Documentación

- [Guía de Importación CSV](docs/guia_carga_datos.md)
- [Colección Postman](docs/postman_collection.json)
- [Variables SENAMHI](docs/senamhi_variables.md)

## 🤝 Contribución

1. Crear rama: `git checkout -b feature/mi-feature`
2. Commit: `git commit -am 'Agregar feature'`
3. Push: `git push origin feature/mi-feature`
4. Pull Request

## 📄 Licencia

MIT License - Copyright 2026 COSECHAIA Team

## 📧 Soporte

Para reportar bugs o sugerir features, abrir un issue en el repositorio.

---

**Construido con ❤️ para agricultores del Perú**

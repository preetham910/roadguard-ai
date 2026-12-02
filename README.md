# RoadGuard AI – Intelligent Road Hazard Detection and Reporting System

A smart-city full-stack web application built for **VVCE (Vidyavardhaka College of Engineering) campus roads and surrounding Mysuru, Karnataka corridors**. RoadGuard AI detects **Potholes**, **Road Cracks**, and **Waterlogging** from uploaded road images or dashcam videos using **OpenCV** preprocessing and **Ultralytics YOLO**, estimates hazard severity, captures GPS coordinates, and equips municipal administrators with an interactive Leaflet map, analytics dashboard, and CSV/PDF maintenance reporting.

---

## Project Structure

```text
roadguard-ai/
├── README.md
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── public/images/hero-road.svg
│   └── src/
│       ├── components/   # Navbar, Footer, Badges, CameraCaptureModal, LocationPickerMap, ReportDetailModal
│       ├── layouts/      # MainLayout
│       ├── pages/        # LandingPage, LoginPage, RegisterPage, UserDashboard, DetectionResultsPage, InteractiveMapPage, AdminDashboard, ReportManagementPage
│       ├── services/     # Axios API client, authService, detectionService, reportService, exportService (CSV/PDF)
│       └── hooks/        # useAuth context provider
└── backend/
    ├── main.py
    ├── requirements.txt
    ├── .env.example
    ├── weights/          # Place trained YOLO weights (best.pt / best-seg.pt) here
    ├── uploads/          # Stored original, annotated, and segmented road images
    ├── tests/test_api.py
    └── app/
        ├── ai/           # preprocessor.py (OpenCV CLAHE & MP4 sampling), severity.py, yolo_service.py
        ├── core/         # config.py, security.py (JWT & bcrypt)
        ├── database/     # session.py, seed.py (VVCE Mysuru initial records)
        ├── models/       # SQLAlchemy ORM: Users, Locations, DetectionResults, HazardReports, MaintenanceUpdates
        ├── schemas/      # Pydantic request/response schemas
        ├── services/     # Business logic for auth, detection, reports, dashboard stats
        └── routes/       # FastAPI endpoints (/api/auth, /api/detection, /api/reports, /api/dashboard)
```

---

## Key Features

- **Landing Page**: Smart-city hero (*"Smarter Roads. Safer Journeys."*), 4-stage pipeline overview, Pothole / Road Crack / Waterlogging cards, project objectives, and **UN SDG 3, SDG 9 & SDG 11** alignment.
- **User Dashboard**: Upload JPG/PNG/JPEG images or MP4 videos, capture snapshots via WebRTC device camera, pinpoint GPS via browser Geolocation or interactive Mysuru map picker, and submit for AI inspection.
- **AI Detection Results Page**: Side-by-side Original vs. AI-annotated bounding box & segmented damaged-area mask views, confidence score, severity level (`Low`, `Medium`, `High`, `Critical`), GPS coordinates, and OpenCV preprocessing telemetry.
- **Honest Demo Mode**: If trained YOLO weights (`weights/best.pt`) are not present, the backend switches to a clearly labelled **Demo Mode** (`inference_mode: "demo"`) with prominent UI banners so simulated previews are never misrepresented as real AI predictions.
- **Interactive Leaflet Map**: OpenStreetMap centered on VVCE Mysuru (`12.3352° N, 76.6175° E`) with severity-coded markers (Yellow = Low, Orange = Medium, Red = High, Dark Red = Critical) and live filters.
- **Admin Dashboard & Report Management**: KPI summary cards, Recharts hazard/severity/monthly trend visualizations, search & filter table, status updates (`Pending` / `In Progress` / `Resolved`) with audit remarks, and **CSV / PDF exports**.

---

## Prerequisites

- **Python** 3.10+ (tested on Python 3.12)
- **Node.js** 18+ and **npm**
- **Database**: MySQL 8+ or PostgreSQL 14+ (or zero-setup SQLite fallback for local demonstrations)

---

## Backend Setup & Run

```bash
cd roadguard-ai/backend

# 1. Create and activate a virtual environment
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment variables
cp .env.example .env
# Edit .env to set DATABASE_URL for PostgreSQL or MySQL if desired:
# PostgreSQL: DATABASE_URL=postgresql+psycopg://postgres:password@localhost:5432/roadguard_ai
# MySQL:      DATABASE_URL=mysql+pymysql://root:password@localhost:3306/roadguard_ai

# 4. (Optional) Place trained Ultralytics YOLO weights
# Copy your trained model to: backend/weights/best.pt
# Optional segmentation model:  backend/weights/best-seg.pt

# 5. Start FastAPI server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Interactive API documentation is available at:
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

---

## Frontend Setup & Run

```bash
cd roadguard-ai/frontend

# 1. Install dependencies
npm install

# 2. Start Vite development server
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api` and `/uploads` requests to `http://127.0.0.1:8000`.

---

## Default Demo Accounts (Seeded Automatically)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@roadguard.ai` | `Admin@123` |
| **Citizen Reporter** | `citizen@vvce.ac.in` | `User@123` |

---

## Running Backend Tests

```bash
cd roadguard-ai/backend
.venv\Scripts\python.exe -m pytest -v
```

---

## Free Cloud Deployment (Cloudflare Pages + Render + Neon + Cloudinary)

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete step-by-step cloud deployment guide covering:
- **Neon Free PostgreSQL** (`DATABASE_URL`)
- **Cloudinary Free Tier** (`CLOUDINARY_*` persistent image storage)
- **Render Free Web Service** (`uvicorn main:app --host 0.0.0.0 --port $PORT`, `JWT_SECRET`, `CORS_ORIGINS`)
- **Cloudflare Pages** (`VITE_API_URL`, `npm run build` -> `dist`)


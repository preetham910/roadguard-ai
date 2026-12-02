from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.ai.yolo_service import ai_service
from app.core.config import settings
from app.database.seed import seed_initial_data
from app.database.session import Base, SessionLocal, engine
from app.routes import auth, dashboard, detection, reports
from app.services.storage_service import storage_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database tables exist and seed initial VVCE Mysuru demonstration data
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="RoadGuard AI – Intelligent Road Hazard Detection & Reporting API",
    description=(
        "REST API for RoadGuard AI: OpenCV preprocessing, Ultralytics YOLO road hazard "
        "detection (Pothole, Road Crack, Waterlogging), GPS mapping, and municipal maintenance management."
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

cors_kwargs = {
    "allow_origins": settings.cors_origins_list,
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}
if settings.effective_cors_origin_regex:
    cors_kwargs["allow_origin_regex"] = settings.effective_cors_origin_regex

app.add_middleware(CORSMiddleware, **cors_kwargs)

app.mount("/uploads", StaticFiles(directory=str(settings.upload_root)), name="uploads")

app.include_router(auth.router)
app.include_router(detection.router)
app.include_router(reports.router)
app.include_router(dashboard.router)


@app.get("/", tags=["System"])
def root():
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "ok",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["System"])
def health_check():
    status = ai_service.get_model_status()
    db_status = "connected"
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = f"error: {exc.__class__.__name__}"
    finally:
        db.close()

    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "database": db_status,
        "storage_mode": storage_service.storage_mode,
        "ai_status": status,
    }

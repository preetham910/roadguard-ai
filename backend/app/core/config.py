from pathlib import Path
from typing import List, Optional

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    APP_NAME: str = "RoadGuard AI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"

    # Supports either JWT_SECRET (recommended for Render/cloud) or SECRET_KEY
    SECRET_KEY: str = Field(
        default="dev-only-roadguard-secret-change-in-production",
        validation_alias=AliasChoices("JWT_SECRET", "SECRET_KEY"),
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720

    # Neon PostgreSQL / MySQL / SQLite URL
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'roadguard.db').as_posix()}"

    # AI / YOLO Configuration
    YOLO_MODEL_PATH: str = "weights/best.pt"
    YOLO_SEG_MODEL_PATH: str = "weights/best-seg.pt"
    YOLO_CONF_THRESHOLD: float = 0.25

    # Local fallback uploads directory & optional Cloudinary persistent storage
    UPLOAD_DIR: str = "uploads"
    CLOUDINARY_URL: Optional[str] = None
    CLOUDINARY_CLOUD_NAME: Optional[str] = None
    CLOUDINARY_API_KEY: Optional[str] = None
    CLOUDINARY_API_SECRET: Optional[str] = None

    # CORS configuration
    FRONTEND_URL: str = ""
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    CORS_ORIGIN_REGEX: Optional[str] = None

    # Configurable severity thresholds based on damaged area ratio (%) & hazard count
    SEVERITY_CRITICAL_AREA_PCT: float = 12.0
    SEVERITY_HIGH_AREA_PCT: float = 6.0
    SEVERITY_MEDIUM_AREA_PCT: float = 2.0

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    @property
    def sqlalchemy_database_url(self) -> str:
        """Normalize postgres:// or postgresql:// URLs (e.g. Neon) to postgresql+psycopg://."""
        url = self.DATABASE_URL.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://") and "+psycopg" not in url.split("://", 1)[0]:
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]
        if self.FRONTEND_URL.strip():
            fe = self.FRONTEND_URL.strip().rstrip("/")
            if fe not in origins:
                origins.append(fe)
        return origins

    @property
    def effective_cors_origin_regex(self) -> Optional[str]:
        if self.CORS_ORIGIN_REGEX is not None:
            return self.CORS_ORIGIN_REGEX.strip() or None
        if not self.is_production:
            return r"http://(localhost|127\.0\.0\.1)(:\d+)?"
        # Allow Cloudflare Pages preview subdomains (*.pages.dev) in production if needed
        return r"^https://([a-z0-9-]+\.)?pages\.dev$"

    @property
    def cloudinary_enabled(self) -> bool:
        return bool(
            self.CLOUDINARY_URL
            or (self.CLOUDINARY_CLOUD_NAME and self.CLOUDINARY_API_KEY and self.CLOUDINARY_API_SECRET)
        )

    @property
    def upload_root(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        return p if p.is_absolute() else (BASE_DIR / p)

    @property
    def originals_dir(self) -> Path:
        return self.upload_root / "originals"

    @property
    def annotated_dir(self) -> Path:
        return self.upload_root / "annotated"

    @property
    def segmented_dir(self) -> Path:
        return self.upload_root / "segmented"

    @property
    def model_path_resolved(self) -> Path:
        p = Path(self.YOLO_MODEL_PATH)
        return p if p.is_absolute() else (BASE_DIR / p)

    @property
    def seg_model_path_resolved(self) -> Path:
        p = Path(self.YOLO_SEG_MODEL_PATH)
        return p if p.is_absolute() else (BASE_DIR / p)


settings = Settings()
settings.originals_dir.mkdir(parents=True, exist_ok=True)
settings.annotated_dir.mkdir(parents=True, exist_ok=True)
settings.segmented_dir.mkdir(parents=True, exist_ok=True)
(BASE_DIR / "weights").mkdir(parents=True, exist_ok=True)

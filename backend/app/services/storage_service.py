import logging
from pathlib import Path

from app.core.config import settings

logger = logging.getLogger(__name__)


class PersistentStorageService:
    """
    Handles image persistence.
    - When Cloudinary credentials are configured (recommended on Render Free),
      images are uploaded to Cloudinary and permanent HTTPS URLs are returned.
    - Otherwise, falls back to local backend/uploads/ storage for local dev.
    """

    def __init__(self) -> None:
        self._configured = False

    def _ensure_configured(self) -> bool:
        if not settings.cloudinary_enabled:
            return False
        if self._configured:
            return True
        try:
            import cloudinary

            if settings.CLOUDINARY_URL:
                cloudinary.config(cloudinary_url=settings.CLOUDINARY_URL, secure=True)
            else:
                cloudinary.config(
                    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
                    api_key=settings.CLOUDINARY_API_KEY,
                    api_secret=settings.CLOUDINARY_API_SECRET,
                    secure=True,
                )
            self._configured = True
            return True
        except Exception as exc:
            logger.warning("Failed to configure Cloudinary storage: %s", exc)
            return False

    @property
    def storage_mode(self) -> str:
        return "cloudinary" if settings.cloudinary_enabled else "local"

    def persist_image(self, local_path: Path, rel_fallback: str, folder: str = "roadguard-ai") -> str:
        """Upload a local image to Cloudinary if enabled, else return relative local path."""
        if not self._ensure_configured():
            return rel_fallback

        try:
            import cloudinary.uploader

            res = cloudinary.uploader.upload(
                str(local_path),
                folder=folder,
                resource_type="image",
                use_filename=True,
                unique_filename=True,
            )
            secure_url = res.get("secure_url")
            if secure_url:
                return secure_url
        except Exception as exc:
            logger.warning("Cloudinary upload failed for %s (%s); keeping local path.", local_path, exc)

        return rel_fallback


storage_service = PersistentStorageService()

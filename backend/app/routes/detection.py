from typing import List

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.ai.yolo_service import ai_service
from app.core.security import get_current_user
from app.database.session import get_db
from app.models.models import User
from app.schemas.detection import AnalyzeRequest, DetectionResultOut, UploadResponse
from app.services.detection_service import (
    analyze_and_record,
    get_detection_result_by_id,
    list_detection_results,
    save_uploaded_media,
)

router = APIRouter(prefix="/api/detection", tags=["AI Detection"])


@router.get("/model-status")
def model_status():
    """Return current YOLO model availability and inference mode ('yolo' or 'demo')."""
    return ai_service.get_model_status()


@router.post("/upload", response_model=UploadResponse)
def upload_media(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Upload a road image (JPG/PNG/JPEG) or video (MP4) for analysis."""
    return save_uploaded_media(file)


@router.post("/analyze", response_model=DetectionResultOut)
def analyze_media(
    payload: AnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run OpenCV preprocessing and YOLO road hazard detection on uploaded media."""
    return analyze_and_record(db, current_user, payload)


@router.get("/results", response_model=List[DetectionResultOut])
def get_results(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List detection results (all results for admins, own results for standard users)."""
    return list_detection_results(db, current_user)


@router.get("/results/{result_id}", response_model=DetectionResultOut)
def get_result(
    result_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a specific AI detection result by ID."""
    return get_detection_result_by_id(db, result_id, current_user)

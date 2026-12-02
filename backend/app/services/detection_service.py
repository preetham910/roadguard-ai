import json
import shutil
import uuid
from pathlib import Path
from typing import List, Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.ai.preprocessor import extract_best_video_frame
from app.ai.yolo_service import DEMO_NOTICE_TEXT, ai_service
from app.core.config import settings
from app.models.models import DetectionResult, HazardReport, Location, User
from app.schemas.detection import AnalyzeRequest, DetectionResultOut, UploadResponse
from app.services.storage_service import storage_service

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png"}
ALLOWED_VIDEO_EXTS = {".mp4"}


def _to_public_url(rel_path: Optional[str]) -> Optional[str]:
    if not rel_path:
        return None
    if rel_path.startswith(("http://", "https://")):
        return rel_path
    normalized = rel_path.replace("\\", "/").lstrip("/")
    if normalized.startswith("uploads/"):
        return f"/{normalized}"
    return f"/uploads/{normalized}"


def save_uploaded_media(file: UploadFile) -> UploadResponse:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTS and ext not in ALLOWED_VIDEO_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload JPG, JPEG, PNG images or MP4 videos.",
        )

    upload_id = uuid.uuid4().hex[:12]
    is_video = ext in ALLOWED_VIDEO_EXTS
    raw_name = f"{upload_id}{ext}"
    raw_dest = settings.originals_dir / raw_name

    with raw_dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    if raw_dest.stat().st_size == 0:
        raw_dest.unlink(missing_ok=True)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

    frames_sampled = None
    width = None
    height = None

    if is_video:
        extracted_name = f"{upload_id}_frame.jpg"
        extracted_path = settings.originals_dir / extracted_name
        try:
            frame, vid_meta = extract_best_video_frame(raw_dest, extracted_path)
            height, width = frame.shape[:2]
            frames_sampled = vid_meta.get("frames_sampled")
            rel_path = f"originals/{extracted_name}"
        except Exception as exc:
            raw_dest.unlink(missing_ok=True)
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
        media_type = "video"
    else:
        import cv2

        img = cv2.imread(str(raw_dest))
        if img is None:
            raw_dest.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file could not be decoded as a valid image.",
            )
        height, width = img.shape[:2]
        rel_path = f"originals/{raw_name}"
        media_type = "image"

    return UploadResponse(
        upload_id=upload_id,
        original_image_path=rel_path,
        original_image_url=_to_public_url(rel_path) or "",
        media_type=media_type,
        filename=file.filename,
        width=width,
        height=height,
        frames_sampled=frames_sampled,
    )


def _resolve_original_file(rel_or_upload_path: str) -> Path:
    cleaned = rel_or_upload_path.replace("\\", "/").lstrip("/")
    if cleaned.startswith("uploads/"):
        cleaned = cleaned[len("uploads/") :]
    candidate = (settings.upload_root / cleaned).resolve()
    if not str(candidate).startswith(str(settings.upload_root.resolve())) or not candidate.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Uploaded media file not found on server.",
        )
    return candidate


def analyze_and_record(
    db: Session,
    user: User,
    payload: AnalyzeRequest,
    filename_hint: str = "",
) -> DetectionResultOut:
    if not payload.original_image_path and not payload.upload_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either original_image_path or upload_id must be provided.",
        )

    if payload.original_image_path:
        orig_abs = _resolve_original_file(payload.original_image_path)
        orig_rel = f"originals/{orig_abs.name}"
    else:
        matches = list(settings.originals_dir.glob(f"{payload.upload_id}*"))
        image_matches = [m for m in matches if m.suffix.lower() in ALLOWED_IMAGE_EXTS]
        if not image_matches:
            raise HTTPException(status_code=404, detail="Uploaded media for upload_id not found.")
        orig_abs = image_matches[0]
        orig_rel = f"originals/{orig_abs.name}"

    token_id = uuid.uuid4().hex[:10]
    annotated_rel = f"annotated/{token_id}_annotated.jpg"
    segmented_rel = f"segmented/{token_id}_segmented.jpg"
    annotated_abs = settings.upload_root / annotated_rel
    segmented_abs = settings.upload_root / segmented_rel

    analysis = ai_service.analyze_image(
        original_path=orig_abs,
        annotated_path=annotated_abs,
        segmented_path=segmented_abs,
        filename_hint=filename_hint,
    )

    orig_stored = storage_service.persist_image(orig_abs, orig_rel, folder="roadguard-ai/originals")
    ann_stored = storage_service.persist_image(annotated_abs, annotated_rel, folder="roadguard-ai/annotated")
    seg_stored = (
        storage_service.persist_image(segmented_abs, segmented_rel, folder="roadguard-ai/segmented")
        if analysis["segmentation_available"]
        else None
    )

    det_record = DetectionResult(
        user_id=user.id,
        original_image_path=orig_stored,
        annotated_image_path=ann_stored,
        segmented_image_path=seg_stored,
        media_type=payload.media_type,
        primary_hazard_type=analysis["primary_hazard_type"],
        confidence_score=analysis["confidence_score"],
        severity=analysis["severity"],
        damaged_area_ratio=analysis["damaged_area_ratio"],
        segmentation_available=analysis["segmentation_available"],
        inference_mode=analysis["inference_mode"],
        model_name=analysis["model_name"],
        detections_json=json.dumps(analysis["detections"]),
        preprocessing_info_json=json.dumps(analysis["preprocessing_info"]),
    )
    db.add(det_record)
    db.flush()

    location = Location(
        latitude=payload.latitude,
        longitude=payload.longitude,
        road_name=payload.road_name.strip() or "VVCE Campus Road",
        area=payload.area.strip() or "Gokulam III Stage",
        city="Mysuru",
        state="Karnataka",
        landmark=payload.landmark.strip() if payload.landmark else None,
    )
    db.add(location)
    db.flush()

    report = HazardReport(
        user_id=user.id,
        detection_result_id=det_record.id,
        location_id=location.id,
        hazard_type=det_record.primary_hazard_type,
        confidence_score=det_record.confidence_score,
        severity=det_record.severity,
        image_path=det_record.original_image_path,
        annotated_image_path=det_record.annotated_image_path,
        latitude=payload.latitude,
        longitude=payload.longitude,
        description=payload.description.strip() if payload.description else None,
        status="Pending",
    )
    db.add(report)
    db.commit()
    db.refresh(det_record)
    db.refresh(report)

    return serialize_detection_result(det_record, report, location)


def serialize_detection_result(
    det: DetectionResult,
    report: Optional[HazardReport] = None,
    location: Optional[Location] = None,
) -> DetectionResultOut:
    rep = report or det.hazard_report
    loc = location or (rep.location if rep else None)

    return DetectionResultOut(
        id=det.id,
        user_id=det.user_id,
        report_id=rep.id if rep else None,
        original_image_path=det.original_image_path,
        original_image_url=_to_public_url(det.original_image_path) or "",
        annotated_image_path=det.annotated_image_path,
        annotated_image_url=_to_public_url(det.annotated_image_path),
        segmented_image_path=det.segmented_image_path,
        segmented_image_url=_to_public_url(det.segmented_image_path),
        media_type=det.media_type,
        primary_hazard_type=det.primary_hazard_type,
        confidence_score=det.confidence_score,
        severity=det.severity,
        damaged_area_ratio=det.damaged_area_ratio,
        segmentation_available=det.segmentation_available,
        inference_mode=det.inference_mode,
        demo_notice=DEMO_NOTICE_TEXT if det.inference_mode == "demo" else None,
        model_name=det.model_name,
        detections=json.loads(det.detections_json or "[]"),
        preprocessing_info=json.loads(det.preprocessing_info_json or "{}"),
        latitude=rep.latitude if rep else None,
        longitude=rep.longitude if rep else None,
        road_name=loc.road_name if loc else None,
        area=loc.area if loc else None,
        description=rep.description if rep else None,
        status=rep.status if rep else None,
        detected_at=det.detected_at,
    )


def list_detection_results(db: Session, user: User) -> List[DetectionResultOut]:
    query = db.query(DetectionResult).order_by(DetectionResult.detected_at.desc())
    if user.role != "admin":
        query = query.filter(DetectionResult.user_id == user.id)
    results = query.all()
    return [serialize_detection_result(item) for item in results]


def get_detection_result_by_id(db: Session, result_id: int, user: User) -> DetectionResultOut:
    det = db.query(DetectionResult).filter(DetectionResult.id == result_id).first()
    if not det:
        raise HTTPException(status_code=404, detail="Detection result not found.")
    if user.role != "admin" and det.user_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied to this detection result.")
    return serialize_detection_result(det)

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class BoundingBoxDetection(BaseModel):
    class_name: str
    confidence: float  # percentage 0-100
    bbox: List[float]  # [x1, y1, x2, y2] in pixels
    area_percentage: float
    polygon: Optional[List[List[float]]] = None


class UploadResponse(BaseModel):
    upload_id: str
    original_image_path: str
    original_image_url: str
    media_type: str
    filename: str
    width: Optional[int] = None
    height: Optional[int] = None
    frames_sampled: Optional[int] = None


class AnalyzeRequest(BaseModel):
    upload_id: Optional[str] = None
    original_image_path: Optional[str] = None
    media_type: str = "image"
    latitude: float = Field(default=12.3352, ge=-90, le=90)
    longitude: float = Field(default=76.6175, ge=-180, le=180)
    road_name: str = Field(default="VVCE Campus Road", max_length=180)
    area: str = Field(default="Gokulam III Stage", max_length=120)
    landmark: Optional[str] = Field(default=None, max_length=180)
    description: Optional[str] = Field(default=None, max_length=1000)


class DetectionResultOut(BaseModel):
    id: int
    user_id: int
    report_id: Optional[int] = None
    original_image_path: str
    original_image_url: str
    annotated_image_path: Optional[str] = None
    annotated_image_url: Optional[str] = None
    segmented_image_path: Optional[str] = None
    segmented_image_url: Optional[str] = None
    media_type: str
    primary_hazard_type: str
    confidence_score: float
    severity: str
    damaged_area_ratio: float
    segmentation_available: bool
    inference_mode: str  # 'yolo' | 'demo'
    demo_notice: Optional[str] = None
    model_name: str
    detections: List[BoundingBoxDetection] = []
    preprocessing_info: Dict[str, Any] = {}
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    road_name: Optional[str] = None
    area: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    detected_at: datetime

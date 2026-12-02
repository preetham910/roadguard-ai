from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class LocationOut(BaseModel):
    id: int
    latitude: float
    longitude: float
    road_name: str
    area: str
    city: str
    state: str
    landmark: Optional[str] = None

    model_config = {"from_attributes": True}


class MaintenanceUpdateOut(BaseModel):
    id: int
    report_id: int
    updated_by_user_id: int
    updated_by_name: Optional[str] = None
    previous_status: Optional[str] = None
    new_status: str
    remarks: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ReportStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(Pending|In Progress|Resolved)$")
    maintenance_remarks: Optional[str] = Field(default=None, max_length=1000)


class HazardReportOut(BaseModel):
    id: int
    user_id: int
    reporter_name: Optional[str] = None
    reporter_email: Optional[str] = None
    detection_result_id: Optional[int] = None
    hazard_type: str
    confidence_score: float
    severity: str
    image_path: str
    image_url: str
    annotated_image_path: Optional[str] = None
    annotated_image_url: Optional[str] = None
    segmented_image_url: Optional[str] = None
    latitude: float
    longitude: float
    road_name: Optional[str] = None
    area: Optional[str] = None
    city: str = "Mysuru"
    description: Optional[str] = None
    status: str
    maintenance_remarks: Optional[str] = None
    inference_mode: str = "demo"
    segmentation_available: bool = False
    damaged_area_ratio: float = 0.0
    reported_at: datetime
    updated_at: datetime
    location: Optional[LocationOut] = None
    maintenance_updates: List[MaintenanceUpdateOut] = []

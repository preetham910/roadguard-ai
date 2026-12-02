from typing import List
from pydantic import BaseModel


class DistributionItem(BaseModel):
    name: str
    count: int


class MonthlyTrendItem(BaseModel):
    month: str
    total: int
    potholes: int
    cracks: int
    waterlogging: int


class RecentActivityItem(BaseModel):
    id: int
    hazard_type: str
    severity: str
    status: str
    confidence_score: float
    road_name: str
    latitude: float
    longitude: float
    inference_mode: str
    reported_at: str


class DashboardStatsOut(BaseModel):
    total_hazards: int
    total_potholes: int
    total_cracks: int
    total_waterlogging: int
    critical_hazards: int
    pending_reports: int
    in_progress_reports: int
    resolved_reports: int
    yolo_model_loaded: bool
    inference_mode: str
    hazard_distribution: List[DistributionItem]
    severity_distribution: List[DistributionItem]
    monthly_trends: List[MonthlyTrendItem]
    recent_activity: List[RecentActivityItem]

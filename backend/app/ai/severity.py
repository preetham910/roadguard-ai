from typing import List, Dict, Any

from app.core.config import settings


HAZARD_SEVERITY_WEIGHTS = {
    "Pothole": 1.25,
    "Waterlogging": 1.15,
    "Road Crack": 0.90,
}


def estimate_severity(
    detections: List[Dict[str, Any]],
    total_damaged_area_pct: float,
) -> str:
    """
    Estimate road hazard severity using configurable damaged-area thresholds,
    hazard class risk weights, and multi-hazard density.
    """
    if not detections:
        return "Low"

    max_weight = max(
        HAZARD_SEVERITY_WEIGHTS.get(d.get("class_name", "Road Crack"), 1.0)
        for d in detections
    )
    count_bonus = max(0, len(detections) - 1) * 1.1
    effective_score = (total_damaged_area_pct * max_weight) + count_bonus

    if effective_score >= settings.SEVERITY_CRITICAL_AREA_PCT:
        return "Critical"
    if effective_score >= settings.SEVERITY_HIGH_AREA_PCT:
        return "High"
    if effective_score >= settings.SEVERITY_MEDIUM_AREA_PCT:
        return "Medium"
    return "Low"

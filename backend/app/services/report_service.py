from collections import defaultdict
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app.ai.yolo_service import ai_service
from app.models.models import HazardReport, MaintenanceUpdate, User
from app.schemas.dashboard import (
    DashboardStatsOut,
    DistributionItem,
    MonthlyTrendItem,
    RecentActivityItem,
)
from app.schemas.report import HazardReportOut, LocationOut, MaintenanceUpdateOut, ReportStatusUpdate
from app.services.detection_service import _to_public_url


def serialize_report(report: HazardReport) -> HazardReportOut:
    loc = report.location
    det = report.detection_result
    updates = [
        MaintenanceUpdateOut(
            id=u.id,
            report_id=u.report_id,
            updated_by_user_id=u.updated_by_user_id,
            updated_by_name=u.updated_by.full_name if u.updated_by else "Administrator",
            previous_status=u.previous_status,
            new_status=u.new_status,
            remarks=u.remarks,
            created_at=u.created_at,
        )
        for u in (report.maintenance_updates or [])
    ]

    return HazardReportOut(
        id=report.id,
        user_id=report.user_id,
        reporter_name=report.user.full_name if report.user else None,
        reporter_email=report.user.email if report.user else None,
        detection_result_id=report.detection_result_id,
        hazard_type=report.hazard_type,
        confidence_score=report.confidence_score,
        severity=report.severity,
        image_path=report.image_path,
        image_url=_to_public_url(report.image_path) or "",
        annotated_image_path=report.annotated_image_path,
        annotated_image_url=_to_public_url(report.annotated_image_path),
        segmented_image_url=_to_public_url(det.segmented_image_path) if det else None,
        latitude=report.latitude,
        longitude=report.longitude,
        road_name=loc.road_name if loc else "VVCE Campus Road",
        area=loc.area if loc else "Gokulam III Stage",
        city=loc.city if loc else "Mysuru",
        description=report.description,
        status=report.status,
        maintenance_remarks=report.maintenance_remarks,
        inference_mode=det.inference_mode if det else "demo",
        segmentation_available=det.segmentation_available if det else False,
        damaged_area_ratio=det.damaged_area_ratio if det else 0.0,
        reported_at=report.reported_at,
        updated_at=report.updated_at,
        location=LocationOut.model_validate(loc) if loc else None,
        maintenance_updates=updates,
    )


def list_reports(
    db: Session,
    hazard_type: Optional[str] = None,
    severity: Optional[str] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    mine_only: bool = False,
    current_user: Optional[User] = None,
) -> List[HazardReportOut]:
    query = (
        db.query(HazardReport)
        .options(
            joinedload(HazardReport.location),
            joinedload(HazardReport.user),
            joinedload(HazardReport.detection_result),
            joinedload(HazardReport.maintenance_updates).joinedload(MaintenanceUpdate.updated_by),
        )
        .order_by(HazardReport.reported_at.desc())
    )

    if mine_only and current_user:
        query = query.filter(HazardReport.user_id == current_user.id)
    if hazard_type and hazard_type != "All":
        query = query.filter(HazardReport.hazard_type == hazard_type)
    if severity and severity != "All":
        query = query.filter(HazardReport.severity == severity)
    if status_filter and status_filter != "All":
        query = query.filter(HazardReport.status == status_filter)

    reports = query.all()

    if search:
        term = search.strip().lower()
        filtered = []
        for r in reports:
            haystack = " ".join(
                [
                    str(r.id),
                    r.hazard_type or "",
                    r.severity or "",
                    r.status or "",
                    r.description or "",
                    r.location.road_name if r.location else "",
                    r.location.area if r.location else "",
                    r.user.full_name if r.user else "",
                ]
            ).lower()
            if term in haystack:
                filtered.append(r)
        reports = filtered

    return [serialize_report(r) for r in reports]


def get_report_by_id(db: Session, report_id: int) -> HazardReportOut:
    report = (
        db.query(HazardReport)
        .options(
            joinedload(HazardReport.location),
            joinedload(HazardReport.user),
            joinedload(HazardReport.detection_result),
            joinedload(HazardReport.maintenance_updates).joinedload(MaintenanceUpdate.updated_by),
        )
        .filter(HazardReport.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found.")
    return serialize_report(report)


def update_report_status(
    db: Session, report_id: int, payload: ReportStatusUpdate, admin_user: User
) -> HazardReportOut:
    report = db.query(HazardReport).filter(HazardReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found.")

    previous_status = report.status
    report.status = payload.status
    if payload.maintenance_remarks is not None:
        report.maintenance_remarks = payload.maintenance_remarks.strip() or None
    report.updated_at = datetime.now(timezone.utc)

    update_entry = MaintenanceUpdate(
        report_id=report.id,
        updated_by_user_id=admin_user.id,
        previous_status=previous_status,
        new_status=payload.status,
        remarks=payload.maintenance_remarks.strip() if payload.maintenance_remarks else None,
    )
    db.add(update_entry)
    db.commit()

    return get_report_by_id(db, report_id)


def get_dashboard_stats(db: Session) -> DashboardStatsOut:
    reports = (
        db.query(HazardReport)
        .options(joinedload(HazardReport.location), joinedload(HazardReport.detection_result))
        .order_by(HazardReport.reported_at.desc())
        .all()
    )

    total_hazards = len(reports)
    total_potholes = sum(1 for r in reports if r.hazard_type == "Pothole")
    total_cracks = sum(1 for r in reports if r.hazard_type == "Road Crack")
    total_waterlogging = sum(1 for r in reports if r.hazard_type == "Waterlogging")
    critical_hazards = sum(1 for r in reports if r.severity == "Critical")
    pending_reports = sum(1 for r in reports if r.status == "Pending")
    in_progress_reports = sum(1 for r in reports if r.status == "In Progress")
    resolved_reports = sum(1 for r in reports if r.status == "Resolved")

    hazard_distribution = [
        DistributionItem(name="Pothole", count=total_potholes),
        DistributionItem(name="Road Crack", count=total_cracks),
        DistributionItem(name="Waterlogging", count=total_waterlogging),
    ]

    sev_counts = {s: 0 for s in ("Low", "Medium", "High", "Critical")}
    for r in reports:
        if r.severity in sev_counts:
            sev_counts[r.severity] += 1
    severity_distribution = [
        DistributionItem(name=sev, count=count) for sev, count in sev_counts.items()
    ]

    monthly_buckets = defaultdict(lambda: {"total": 0, "potholes": 0, "cracks": 0, "waterlogging": 0})
    for r in reports:
        dt = r.reported_at
        key = dt.strftime("%Y-%m")
        monthly_buckets[key]["total"] += 1
        if r.hazard_type == "Pothole":
            monthly_buckets[key]["potholes"] += 1
        elif r.hazard_type == "Road Crack":
            monthly_buckets[key]["cracks"] += 1
        elif r.hazard_type == "Waterlogging":
            monthly_buckets[key]["waterlogging"] += 1

    monthly_trends = []
    for key in sorted(monthly_buckets.keys()):
        dt_label = datetime.strptime(key, "%Y-%m").strftime("%b %Y")
        bucket = monthly_buckets[key]
        monthly_trends.append(
            MonthlyTrendItem(
                month=dt_label,
                total=bucket["total"],
                potholes=bucket["potholes"],
                cracks=bucket["cracks"],
                waterlogging=bucket["waterlogging"],
            )
        )

    recent_activity = [
        RecentActivityItem(
            id=r.id,
            hazard_type=r.hazard_type,
            severity=r.severity,
            status=r.status,
            confidence_score=r.confidence_score,
            road_name=r.location.road_name if r.location else "VVCE Campus Road",
            latitude=r.latitude,
            longitude=r.longitude,
            inference_mode=r.detection_result.inference_mode if r.detection_result else "demo",
            reported_at=r.reported_at.isoformat(),
        )
        for r in reports[:8]
    ]

    model_status = ai_service.get_model_status()

    return DashboardStatsOut(
        total_hazards=total_hazards,
        total_potholes=total_potholes,
        total_cracks=total_cracks,
        total_waterlogging=total_waterlogging,
        critical_hazards=critical_hazards,
        pending_reports=pending_reports,
        in_progress_reports=in_progress_reports,
        resolved_reports=resolved_reports,
        yolo_model_loaded=model_status["yolo_model_loaded"],
        inference_mode=model_status["inference_mode"],
        hazard_distribution=hazard_distribution,
        severity_distribution=severity_distribution,
        monthly_trends=monthly_trends,
        recent_activity=recent_activity,
    )

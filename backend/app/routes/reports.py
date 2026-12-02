from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.security import get_current_admin, get_current_user
from app.database.session import get_db
from app.models.models import User
from app.schemas.report import HazardReportOut, ReportStatusUpdate
from app.services.report_service import get_report_by_id, list_reports, update_report_status

router = APIRouter(prefix="/api/reports", tags=["Hazard Reports"])


@router.get("", response_model=List[HazardReportOut])
def get_reports(
    hazard_type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """List reported road hazards with optional filters for map and report management."""
    return list_reports(
        db=db,
        hazard_type=hazard_type,
        severity=severity,
        status_filter=status,
        search=search,
    )


@router.get("/mine", response_model=List[HazardReportOut])
def get_my_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List hazard reports submitted by the currently authenticated user."""
    return list_reports(db=db, mine_only=True, current_user=current_user)


@router.get("/{report_id}", response_model=HazardReportOut)
def get_report(report_id: int, db: Session = Depends(get_db)):
    """Fetch full details and maintenance history for a single hazard report."""
    return get_report_by_id(db, report_id)


@router.put("/{report_id}/status", response_model=HazardReportOut)
def change_report_status(
    report_id: int,
    payload: ReportStatusUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    """Update hazard report status (Pending / In Progress / Resolved) and log maintenance remarks."""
    return update_report_status(db, report_id, payload, admin_user)

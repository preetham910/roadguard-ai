from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import get_current_admin
from app.database.session import get_db
from app.models.models import User
from app.schemas.dashboard import DashboardStatsOut
from app.services.report_service import get_dashboard_stats

router = APIRouter(prefix="/api/dashboard", tags=["Admin Dashboard"])


@router.get("/stats", response_model=DashboardStatsOut)
def dashboard_stats(
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_current_admin),
):
    """Return aggregated KPI counts, distribution charts, monthly trends, and recent activity."""
    return get_dashboard_stats(db)

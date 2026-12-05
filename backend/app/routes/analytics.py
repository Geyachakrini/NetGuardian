from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.analytics import AnalyticsSummaryResponse, BenchmarkRunItem
from app.services.analytics_service import get_analytics_summary, run_controlled_benchmark

router = APIRouter(prefix="/analytics", tags=["Analytics & Benchmarking"])


@router.get("", response_model=AnalyticsSummaryResponse)
def analytics_summary(db: Session = Depends(get_db)) -> AnalyticsSummaryResponse:
    return get_analytics_summary(db)


@router.post("/benchmark", response_model=List[BenchmarkRunItem])
def trigger_benchmark(
    scenario_name: str = "gradual_congestion_to_offline",
    db: Session = Depends(get_db),
) -> List[BenchmarkRunItem]:
    return run_controlled_benchmark(db, scenario_name=scenario_name)

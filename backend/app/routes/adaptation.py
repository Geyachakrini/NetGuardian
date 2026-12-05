from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.adaptation import AdaptationStatusResponse, PolicyEvaluateRequest
from app.services.adaptation_engine import evaluate_adaptation_policy, get_adaptation_status

router = APIRouter(prefix="/adaptation", tags=["Adaptive Decision Engine"])


@router.post("/policy", response_model=AdaptationStatusResponse)
def evaluate_policy(
    payload: PolicyEvaluateRequest,
    db: Session = Depends(get_db),
) -> AdaptationStatusResponse:
    return evaluate_adaptation_policy(db, payload)


@router.get("/status", response_model=AdaptationStatusResponse)
def adaptation_status(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AdaptationStatusResponse:
    return get_adaptation_status(db, limit=limit)

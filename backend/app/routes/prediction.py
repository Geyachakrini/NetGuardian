from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.prediction import ModelMetricsResponse, PredictRequest, PredictionResponse
from app.services.prediction_service import fetch_model_metrics, list_predictions, run_prediction

router = APIRouter(prefix="/network", tags=["Prediction Engine"])


@router.post("/predict", response_model=PredictionResponse)
def predict_network(
    payload: PredictRequest,
    db: Session = Depends(get_db),
) -> PredictionResponse:
    return run_prediction(db, payload)


@router.get("/predictions", response_model=List[PredictionResponse])
def get_predictions(
    limit: int = Query(default=30, ge=1, le=200),
    is_simulated: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> List[PredictionResponse]:
    return list_predictions(db, limit=limit, is_simulated=is_simulated)


@router.get("/model-metrics", response_model=ModelMetricsResponse)
def get_metrics() -> ModelMetricsResponse:
    metrics = fetch_model_metrics()
    return ModelMetricsResponse(available=metrics is not None, metrics=metrics)

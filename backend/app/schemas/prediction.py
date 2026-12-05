from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class FeatureImportanceItem(BaseModel):
    feature: str
    importance: float


class TelemetryWindowItem(BaseModel):
    latency_ms: float = Field(..., ge=0.0)
    jitter_ms: float = Field(default=0.0, ge=0.0)
    throughput_mbps: float = Field(..., ge=0.0)
    failure_rate: float = Field(default=0.0, ge=0.0, le=100.0)
    packet_loss_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    is_online: bool = True
    recorded_at: Optional[datetime] = None


class PredictRequest(BaseModel):
    is_simulated: bool = False
    horizon_seconds: int = Field(default=15, ge=5, le=60)
    samples: Optional[List[TelemetryWindowItem]] = None


class PredictionResponse(BaseModel):
    id: int
    source: str
    is_simulated: bool
    current_state: str
    predicted_state: str
    degradation_probability: float
    risk_level: str
    prediction_horizon_seconds: int
    model_version: str
    used_ml_model: bool
    explanation: str
    top_features: List[FeatureImportanceItem]
    created_at: datetime


class ModelMetricsResponse(BaseModel):
    available: bool
    metrics: Optional[Dict[str, Any]] = None

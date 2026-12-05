import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

# Ensure repository root (d:\NetGuardian) is importable so `ml.*` resolves cleanly.
_REPO_ROOT = Path(__file__).resolve().parents[3]
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from ml.predict import get_model_metrics, predict_degradation  # noqa: E402
from app.models.network import NetworkSample  # noqa: E402
from app.models.prediction import NetworkPrediction  # noqa: E402
from app.schemas.prediction import FeatureImportanceItem, PredictRequest, PredictionResponse  # noqa: E402
from app.services.network_monitor import derive_network_state  # noqa: E402


def _sample_to_dict(sample: NetworkSample) -> Dict[str, Any]:
    return {
        "latency_ms": sample.latency_ms,
        "jitter_ms": sample.jitter_ms,
        "throughput_mbps": sample.throughput_mbps,
        "failure_rate": sample.failure_rate,
        "packet_loss_pct": sample.packet_loss_pct,
        "is_online": sample.is_online,
        "recorded_at": sample.recorded_at,
    }


def run_prediction(db: Session, payload: PredictRequest) -> PredictionResponse:
    """Run ML/baseline prediction on provided or recent DB telemetry and persist result."""
    if payload.samples and len(payload.samples) > 0:
        window_dicts = [item.model_dump() for item in payload.samples]
        latest = window_dicts[-1]
    else:
        recent_rows = (
            db.query(NetworkSample)
            .filter(NetworkSample.is_simulated == payload.is_simulated)
            .order_by(NetworkSample.recorded_at.desc(), NetworkSample.id.desc())
            .limit(8)
            .all()
        )
        recent_rows.reverse()
        window_dicts = [_sample_to_dict(r) for r in recent_rows]
        latest = (
            window_dicts[-1]
            if window_dicts
            else {
                "latency_ms": 50.0,
                "jitter_ms": 5.0,
                "throughput_mbps": 10.0,
                "failure_rate": 0.0,
                "packet_loss_pct": 0.0,
                "is_online": True,
            }
        )

    current_state = derive_network_state(
        is_online=bool(latest.get("is_online", True)),
        latency_ms=float(latest.get("latency_ms", 0.0)),
        jitter_ms=float(latest.get("jitter_ms", 0.0)),
        throughput_mbps=float(latest.get("throughput_mbps", 0.0)),
        failure_rate=float(latest.get("failure_rate", 0.0)),
    )

    result = predict_degradation(
        telemetry_window=window_dicts,
        horizon_seconds=payload.horizon_seconds,
    )

    record = NetworkPrediction(
        source="simulated" if payload.is_simulated else "live_browser",
        is_simulated=payload.is_simulated,
        current_state=current_state,
        predicted_state=result["predicted_state"],
        degradation_probability=result["degradation_probability"],
        risk_level=result["risk_level"],
        prediction_horizon_seconds=result["prediction_horizon_seconds"],
        model_version=result["model_version"],
        used_ml_model=result["used_ml_model"],
        explanation=result["explanation"],
        top_features_json=json.dumps(result["top_features"]),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return _serialize_prediction(record)


def _serialize_prediction(record: NetworkPrediction) -> PredictionResponse:
    raw_features = json.loads(record.top_features_json)
    return PredictionResponse(
        id=record.id,
        source=record.source,
        is_simulated=record.is_simulated,
        current_state=record.current_state,
        predicted_state=record.predicted_state,
        degradation_probability=record.degradation_probability,
        risk_level=record.risk_level,
        prediction_horizon_seconds=record.prediction_horizon_seconds,
        model_version=record.model_version,
        used_ml_model=record.used_ml_model,
        explanation=record.explanation,
        top_features=[FeatureImportanceItem(**f) for f in raw_features],
        created_at=record.created_at,
    )


def list_predictions(
    db: Session,
    limit: int = 30,
    is_simulated: Optional[bool] = None,
) -> List[PredictionResponse]:
    query = db.query(NetworkPrediction)
    if is_simulated is not None:
        query = query.filter(NetworkPrediction.is_simulated == is_simulated)
    rows = (
        query.order_by(NetworkPrediction.created_at.desc(), NetworkPrediction.id.desc())
        .limit(limit)
        .all()
    )
    return [_serialize_prediction(row) for row in rows]


def fetch_model_metrics() -> Dict[str, Any] | None:
    return get_model_metrics()

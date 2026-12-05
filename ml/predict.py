import json
from pathlib import Path
from typing import Any, Dict, List
import joblib
import pandas as pd

from ml.feature_engineering import FEATURE_COLUMNS, extract_window_features
from ml.preprocessing import clean_telemetry_records

ML_DIR = Path(__file__).resolve().parent
MODEL_PATH = ML_DIR / "model.pkl"
METRICS_PATH = ML_DIR / "metrics.json"

_CACHED_ARTIFACT: Dict[str, Any] | None = None


def _load_artifact() -> Dict[str, Any] | None:
    global _CACHED_ARTIFACT
    if _CACHED_ARTIFACT is not None:
        return _CACHED_ARTIFACT
    if MODEL_PATH.exists():
        _CACHED_ARTIFACT = joblib.load(MODEL_PATH)
        return _CACHED_ARTIFACT
    return None


def _build_explanation(features: Dict[str, float], prob: float, used_ml: bool) -> str:
    reasons: List[str] = []
    if features["is_online_flag"] < 0.5:
        reasons.append("client reported offline connectivity")
    if features["latency_trend"] > 12.0:
        reasons.append(f"rising latency trend (+{features['latency_trend']:.1f} ms/probe)")
    if features["avg_latency_ms"] >= 180.0:
        reasons.append(f"elevated average latency ({features['avg_latency_ms']:.0f} ms)")
    if features["avg_jitter_ms"] >= 35.0:
        reasons.append(f"high jitter ({features['avg_jitter_ms']:.1f} ms)")
    if features["throughput_trend"] < -0.5:
        reasons.append(f"declining throughput ({features['throughput_trend']:.2f} Mbps/probe)")
    if features["avg_throughput_mbps"] < 3.0:
        reasons.append(f"low throughput ({features['avg_throughput_mbps']:.2f} Mbps)")
    if features["request_failure_ratio"] >= 0.05:
        reasons.append(f"request failures ({features['request_failure_ratio']*100:.1f}%)")

    prefix = "Random Forest" if used_ml else "Threshold Baseline (fallback)"
    if not reasons:
        return f"{prefix}: telemetry trends remain stable ({prob*100:.1f}% estimated risk)."
    return f"{prefix} flagged {', '.join(reasons)} ({prob*100:.1f}% estimated risk)."


def predict_degradation(
    telemetry_window: List[Dict[str, Any]],
    horizon_seconds: int = 15,
) -> Dict[str, Any]:
    """
    Predict short-term network degradation risk from a recent telemetry window.
    Returns probability, predicted state, risk level, and human-readable explanation.
    """
    df = clean_telemetry_records(telemetry_window)
    features = extract_window_features(df)

    artifact = _load_artifact()
    if artifact is not None:
        clf = artifact["model"]
        cols = artifact["feature_columns"]
        X = pd.DataFrame([features], columns=cols)
        prob = float(clf.predict_proba(X)[0][1])
        used_ml = True
        model_version = artifact.get("model_version", "rf-v1.0.0")
        importances = artifact.get("feature_importances", [])[:5]
    else:
        # Clearly labelled baseline fallback when model.pkl is absent
        score = 0.1
        if features["avg_latency_ms"] >= 220.0:
            score += 0.35
        if features["latency_trend"] > 15.0:
            score += 0.2
        if features["avg_throughput_mbps"] < 2.5:
            score += 0.25
        if features["request_failure_ratio"] >= 0.08:
            score += 0.25
        if features["is_online_flag"] < 0.5:
            score = 0.95
        prob = min(0.99, score)
        used_ml = False
        model_version = "threshold-baseline-fallback"
        importances = [{"feature": k, "importance": 0.2} for k in FEATURE_COLUMNS[:5]]

    if features["is_online_flag"] < 0.5:
        predicted_state = "OFFLINE"
        risk_level = "HIGH"
    elif prob >= 0.72:
        predicted_state = "CRITICAL"
        risk_level = "HIGH"
    elif prob >= 0.42:
        predicted_state = "DEGRADING"
        risk_level = "MEDIUM"
    else:
        predicted_state = "NORMAL"
        risk_level = "LOW"

    return {
        "degradation_probability": round(prob, 4),
        "predicted_state": predicted_state,
        "risk_level": risk_level,
        "prediction_horizon_seconds": horizon_seconds,
        "model_version": model_version,
        "used_ml_model": used_ml,
        "explanation": _build_explanation(features, prob, used_ml),
        "features": {k: round(v, 4) for k, v in features.items()},
        "top_features": importances,
    }


def get_model_metrics() -> Dict[str, Any] | None:
    if METRICS_PATH.exists():
        return json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    return None

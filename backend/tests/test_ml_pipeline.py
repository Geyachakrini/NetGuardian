import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ml.predict import get_model_metrics, predict_degradation  # noqa: E402


def test_ml_predict_distinguishes_stable_and_degrading():
    stable_window = [
        {
            "latency_ms": 44.0,
            "jitter_ms": 5.0,
            "throughput_mbps": 15.0,
            "failure_rate": 0.0,
            "packet_loss_pct": 0.0,
            "is_online": True,
        }
        for _ in range(5)
    ]
    res_stable = predict_degradation(stable_window)
    assert res_stable["predicted_state"] == "NORMAL"
    assert res_stable["degradation_probability"] < 0.5

    degrading_window = [
        {
            "latency_ms": 130.0 + i * 50.0,
            "jitter_ms": 18.0 + i * 15.0,
            "throughput_mbps": max(1.0, 9.0 - i * 2.0),
            "failure_rate": i * 4.5,
            "packet_loss_pct": i * 3.0,
            "is_online": True,
        }
        for i in range(5)
    ]
    res_deg = predict_degradation(degrading_window)
    assert res_deg["degradation_probability"] >= 0.42
    assert res_deg["predicted_state"] in ("DEGRADING", "CRITICAL")


def test_model_metrics_artifact_exists_if_trained():
    metrics = get_model_metrics()
    if metrics is not None:
        assert "random_forest" in metrics
        assert "threshold_baseline" in metrics
        assert 0.0 <= metrics["random_forest"]["f1_score"] <= 1.0

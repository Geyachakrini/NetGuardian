import json
from datetime import datetime, timezone
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

from ml.data.generate_dataset import OUTPUT_CSV, generate_dataset
from ml.evaluate import evaluate_predictions
from ml.feature_engineering import FEATURE_COLUMNS, build_feature_matrix

ML_DIR = Path(__file__).resolve().parent
MODEL_PATH = ML_DIR / "model.pkl"
METRICS_PATH = ML_DIR / "metrics.json"
MODEL_VERSION = "rf-v1.0.0"
PREDICTION_HORIZON_SECONDS = 15


def threshold_baseline_predict(X: pd.DataFrame) -> np.ndarray:
    """Simple threshold-based baseline (reactive, without trend features)."""
    flags = (
        (X["avg_latency_ms"] >= 220.0)
        | (X["avg_throughput_mbps"] < 2.5)
        | (X["request_failure_ratio"] >= 0.08)
        | (X["is_online_flag"] < 0.5)
    )
    return flags.astype(int).to_numpy()


def train_and_evaluate() -> dict:
    if not OUTPUT_CSV.exists():
        df = generate_dataset()
    else:
        df = pd.read_csv(OUTPUT_CSV)

    # Time-aware / session-chronological split: first 75% sessions train, last 25% test.
    unique_sessions = sorted(df["session_id"].unique())
    split_idx = int(len(unique_sessions) * 0.75)
    train_sessions = set(unique_sessions[:split_idx])
    test_sessions = set(unique_sessions[split_idx:])

    train_df = df[df["session_id"].isin(train_sessions)].copy()
    test_df = df[df["session_id"].isin(test_sessions)].copy()

    X_train, y_train = build_feature_matrix(train_df, window_size=5, horizon_steps=4)
    X_test, y_test = build_feature_matrix(test_df, window_size=5, horizon_steps=4)

    clf = RandomForestClassifier(
        n_estimators=120,
        max_depth=8,
        min_samples_leaf=4,
        class_weight="balanced",
        random_state=42,
    )
    clf.fit(X_train[FEATURE_COLUMNS], y_train)

    rf_preds = clf.predict(X_test[FEATURE_COLUMNS])
    baseline_preds = threshold_baseline_predict(X_test[FEATURE_COLUMNS])

    rf_metrics = evaluate_predictions(y_test.to_numpy(), rf_preds)
    baseline_metrics = evaluate_predictions(y_test.to_numpy(), baseline_preds)

    importances = [
        {
            "feature": name,
            "importance": round(float(score), 4),
        }
        for name, score in sorted(
            zip(FEATURE_COLUMNS, clf.feature_importances_),
            key=lambda item: item[1],
            reverse=True,
        )
    ]

    artifact = {
        "model": clf,
        "feature_columns": FEATURE_COLUMNS,
        "model_version": MODEL_VERSION,
        "prediction_horizon_seconds": PREDICTION_HORIZON_SECONDS,
        "feature_importances": importances,
    }
    joblib.dump(artifact, MODEL_PATH)

    metrics_payload = {
        "model_version": MODEL_VERSION,
        "prediction_horizon_seconds": PREDICTION_HORIZON_SECONDS,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "positive_rate_test": round(float(y_test.mean()), 4),
        "random_forest": rf_metrics,
        "threshold_baseline": baseline_metrics,
        "feature_importances": importances,
    }
    METRICS_PATH.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")
    return metrics_payload


if __name__ == "__main__":
    summary = train_and_evaluate()
    print(json.dumps(summary, indent=2))

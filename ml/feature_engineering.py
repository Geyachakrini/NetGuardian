from typing import Dict, List
import numpy as np
import pandas as pd

FEATURE_COLUMNS: List[str] = [
    "avg_latency_ms",
    "max_latency_ms",
    "latency_trend",
    "avg_jitter_ms",
    "avg_throughput_mbps",
    "throughput_trend",
    "request_failure_ratio",
    "avg_packet_loss_pct",
    "recent_degraded_ratio",
    "is_online_flag",
]


def extract_window_features(window_df: pd.DataFrame) -> Dict[str, float]:
    """
    Extract time-windowed features from a chronological telemetry window.
    Uses only observations up to and including the current timestamp (no future leakage).
    """
    if window_df.empty:
        return {col: 0.0 for col in FEATURE_COLUMNS}

    latencies = window_df["latency_ms"].to_numpy(dtype=float)
    jitters = window_df["jitter_ms"].to_numpy(dtype=float)
    throughputs = window_df["throughput_mbps"].to_numpy(dtype=float)
    failures = window_df["failure_rate"].to_numpy(dtype=float) / 100.0
    losses = window_df["packet_loss_pct"].to_numpy(dtype=float)
    online_flags = window_df["is_online"].to_numpy(dtype=float)

    n = len(latencies)
    if n >= 2:
        x = np.arange(n, dtype=float)
        latency_trend = float(np.polyfit(x, latencies, 1)[0])
        throughput_trend = float(np.polyfit(x, throughputs, 1)[0])
    else:
        latency_trend = 0.0
        throughput_trend = 0.0

    degraded_mask = (latencies >= 200.0) | (jitters >= 50.0) | (failures >= 0.05) | (throughputs < 3.0)

    return {
        "avg_latency_ms": float(np.mean(latencies)),
        "max_latency_ms": float(np.max(latencies)),
        "latency_trend": latency_trend,
        "avg_jitter_ms": float(np.mean(jitters)),
        "avg_throughput_mbps": float(np.mean(throughputs)),
        "throughput_trend": throughput_trend,
        "request_failure_ratio": float(np.mean(failures)),
        "avg_packet_loss_pct": float(np.mean(losses)),
        "recent_degraded_ratio": float(np.mean(degraded_mask)),
        "is_online_flag": float(online_flags[-1]),
    }


def build_feature_matrix(
    df: pd.DataFrame,
    window_size: int = 5,
    horizon_steps: int = 4,
    group_col: str | None = "session_id",
) -> tuple[pd.DataFrame, pd.Series]:
    """
    Build supervised (X, y) samples from chronological sessions.
    y = 1 if network degrades (latency >= 250ms, throughput < 2.0 Mbps, failure_rate >= 10%, or offline)
    within the next `horizon_steps` observations.
    """
    rows: List[Dict[str, float]] = []
    labels: List[int] = []

    groups = df.groupby(group_col, sort=False) if group_col and group_col in df.columns else [(None, df)]

    for _, group in groups:
        g = group.reset_index(drop=True)
        if len(g) < window_size + horizon_steps:
            continue

        for idx in range(window_size - 1, len(g) - horizon_steps):
            window = g.iloc[idx - window_size + 1 : idx + 1]
            future = g.iloc[idx + 1 : idx + 1 + horizon_steps]

            features = extract_window_features(window)
            future_degraded = bool(
                (future["latency_ms"] >= 250.0).any()
                or (future["throughput_mbps"] < 2.0).any()
                or (future["failure_rate"] >= 10.0).any()
                or (~future["is_online"]).any()
            )
            rows.append(features)
            labels.append(1 if future_degraded else 0)

    return pd.DataFrame(rows, columns=FEATURE_COLUMNS), pd.Series(labels, dtype=int)

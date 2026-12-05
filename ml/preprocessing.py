from typing import Any, Dict, List
import pandas as pd

REQUIRED_NUMERIC_COLS = [
    "latency_ms",
    "jitter_ms",
    "throughput_mbps",
    "failure_rate",
    "packet_loss_pct",
]


def clean_telemetry_records(records: List[Dict[str, Any]]) -> pd.DataFrame:
    """Normalize and validate raw telemetry dicts into a clean chronological DataFrame."""
    if not records:
        return pd.DataFrame(
            columns=REQUIRED_NUMERIC_COLS + ["is_online", "recorded_at"]
        )

    df = pd.DataFrame(records).copy()
    for col in REQUIRED_NUMERIC_COLS:
        if col not in df.columns:
            df[col] = 0.0
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0).clip(lower=0.0)

    if "is_online" not in df.columns:
        df["is_online"] = True
    df["is_online"] = df["is_online"].astype(bool)

    if "recorded_at" in df.columns:
        df["recorded_at"] = pd.to_datetime(df["recorded_at"], errors="coerce", utc=True)
        df = df.sort_values("recorded_at").reset_index(drop=True)

    return df

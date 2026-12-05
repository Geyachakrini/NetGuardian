from typing import Any, Dict, List
import numpy as np
from sklearn.metrics import confusion_matrix, f1_score, precision_score, recall_score


def evaluate_predictions(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    probe_interval_seconds: float = 4.0,
    horizon_steps: int = 4,
) -> Dict[str, Any]:
    """Compute classification metrics, false-positive rate, and average prediction lead time."""
    precision = float(precision_score(y_true, y_pred, zero_division=0))
    recall = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))

    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    tn, fp, fn, tp = (int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1]))
    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0

    # Estimate average prediction lead time on true-positive transitions:
    # when a positive event occurs at index t, how many steps ahead (up to horizon_steps)
    # did the model first flag it?
    lead_times: List[float] = []
    n = len(y_true)
    for i in range(n):
        if y_true[i] == 1 and (i == 0 or y_true[i - 1] == 0):
            # Look back up to horizon_steps for earliest consecutive positive prediction
            earliest = None
            for offset in range(horizon_steps):
                idx = i + offset
                if idx < n and y_pred[idx] == 1:
                    earliest = (horizon_steps - offset) * probe_interval_seconds
                    break
            if earliest is not None:
                lead_times.append(earliest)

    avg_lead_time = float(np.mean(lead_times)) if lead_times else 0.0

    return {
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4),
        "false_positive_rate": round(fpr, 4),
        "avg_lead_time_seconds": round(avg_lead_time, 2),
        "confusion_matrix": {
            "tn": tn,
            "fp": fp,
            "fn": fn,
            "tp": tp,
        },
    }

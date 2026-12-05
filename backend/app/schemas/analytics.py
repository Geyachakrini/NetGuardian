from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class BenchmarkRunItem(BaseModel):
    id: int
    scenario_name: str
    mode: str
    failed_requests: int
    total_requests: int
    task_completion_ms: float
    resource_availability_pct: float
    data_transferred_kb: float
    sync_recovery_ms: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AnalyticsSummaryResponse(BaseModel):
    total_telemetry_samples: int
    live_samples: int
    simulated_samples: int
    total_predictions: int
    total_adaptation_events: int
    total_sync_operations: int
    model_metrics: Optional[Dict[str, Any]] = None
    latest_benchmark_pair: List[BenchmarkRunItem]
    benchmark_history: List[BenchmarkRunItem]

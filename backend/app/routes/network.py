from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.network import (
    NetworkStatusResponse,
    PingResponse,
    TelemetryCreateRequest,
    TelemetrySampleResponse,
)
from app.services.network_monitor import (
    get_network_status,
    get_telemetry_history,
    record_telemetry_sample,
)

router = APIRouter(prefix="/network", tags=["Network Monitoring"])

# ~4 KB deterministic padding so browser Resource Timing & probe throughput estimation
# have a measurable transfer size without bloating responses.
_PROBE_PADDING = "NG" * 2048


@router.get("/ping", response_model=PingResponse)
def network_ping() -> PingResponse:
    """Lightweight probe endpoint for real browser latency and throughput estimation."""
    return PingResponse(
        ok=True,
        server_time=datetime.now(timezone.utc),
        payload_padding=_PROBE_PADDING,
    )


@router.post("/telemetry", response_model=TelemetrySampleResponse)
def ingest_telemetry(
    payload: TelemetryCreateRequest,
    db: Session = Depends(get_db),
) -> TelemetrySampleResponse:
    sample = record_telemetry_sample(db, payload)
    return TelemetrySampleResponse.model_validate(sample)


@router.get("/status", response_model=NetworkStatusResponse)
def network_status(
    is_simulated: Optional[bool] = Query(default=None),
    window: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
) -> NetworkStatusResponse:
    return get_network_status(db, is_simulated=is_simulated, rolling_window=window)


@router.get("/history", response_model=List[TelemetrySampleResponse])
def network_history(
    limit: int = Query(default=50, ge=1, le=200),
    is_simulated: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> List[TelemetrySampleResponse]:
    rows = get_telemetry_history(db, limit=limit, is_simulated=is_simulated)
    return [TelemetrySampleResponse.model_validate(row) for row in rows]

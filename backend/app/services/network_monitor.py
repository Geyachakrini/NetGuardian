from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.network import NetworkSample
from app.schemas.network import NetworkStatusResponse, TelemetryCreateRequest


def derive_network_state(
    is_online: bool,
    latency_ms: float,
    jitter_ms: float,
    throughput_mbps: float,
    failure_rate: float,
) -> str:
    """Classify observed connectivity into one of the four primary states."""
    if not is_online:
        return "OFFLINE"
    if latency_ms >= 500.0 or failure_rate >= 20.0 or throughput_mbps < 1.0:
        return "CRITICAL"
    if latency_ms >= 200.0 or jitter_ms >= 50.0 or failure_rate >= 5.0 or throughput_mbps < 3.0:
        return "DEGRADING"
    return "NORMAL"


def record_telemetry_sample(db: Session, payload: TelemetryCreateRequest) -> NetworkSample:
    """Persist a real or simulated telemetry sample."""
    sample = NetworkSample(
        source=payload.source,
        is_simulated=payload.is_simulated,
        latency_ms=round(payload.latency_ms, 2),
        jitter_ms=round(payload.jitter_ms, 2),
        throughput_mbps=round(payload.throughput_mbps, 3),
        success_rate=round(payload.success_rate, 2),
        failure_rate=round(payload.failure_rate, 2),
        packet_loss_pct=round(payload.packet_loss_pct, 2),
        is_online=payload.is_online,
        effective_connection_type=payload.effective_connection_type,
        sample_window_size=payload.sample_window_size,
    )
    db.add(sample)
    db.commit()
    db.refresh(sample)
    return sample


def get_telemetry_history(
    db: Session,
    limit: int = 50,
    is_simulated: Optional[bool] = None,
) -> List[NetworkSample]:
    """Return recent telemetry samples ordered oldest-to-newest for charting."""
    query = db.query(NetworkSample)
    if is_simulated is not None:
        query = query.filter(NetworkSample.is_simulated == is_simulated)
    rows = query.order_by(NetworkSample.recorded_at.desc(), NetworkSample.id.desc()).limit(limit).all()
    rows.reverse()
    return rows


def get_network_status(
    db: Session,
    is_simulated: Optional[bool] = None,
    rolling_window: int = 10,
) -> NetworkStatusResponse:
    """Compute current network status and rolling averages from recent samples."""
    query = db.query(NetworkSample)
    if is_simulated is not None:
        query = query.filter(NetworkSample.is_simulated == is_simulated)

    recent = (
        query.order_by(NetworkSample.recorded_at.desc(), NetworkSample.id.desc())
        .limit(rolling_window)
        .all()
    )

    if not recent:
        return NetworkStatusResponse(
            has_data=False,
            source="simulated" if is_simulated else "live_browser",
            is_simulated=bool(is_simulated),
            network_state="NORMAL",
            is_online=True,
            sample_count=0,
        )

    latest = recent[0]
    avg_latency = round(sum(r.latency_ms for r in recent) / len(recent), 2)
    avg_throughput = round(sum(r.throughput_mbps for r in recent) / len(recent), 3)
    state = derive_network_state(
        is_online=latest.is_online,
        latency_ms=latest.latency_ms,
        jitter_ms=latest.jitter_ms,
        throughput_mbps=latest.throughput_mbps,
        failure_rate=latest.failure_rate,
    )

    return NetworkStatusResponse(
        has_data=True,
        source=latest.source,
        is_simulated=latest.is_simulated,
        network_state=state,
        is_online=latest.is_online,
        latency_ms=latest.latency_ms,
        jitter_ms=latest.jitter_ms,
        throughput_mbps=latest.throughput_mbps,
        success_rate=latest.success_rate,
        failure_rate=latest.failure_rate,
        packet_loss_pct=latest.packet_loss_pct,
        effective_connection_type=latest.effective_connection_type,
        rolling_avg_latency_ms=avg_latency,
        rolling_avg_throughput_mbps=avg_throughput,
        sample_count=len(recent),
        last_recorded_at=latest.recorded_at,
    )

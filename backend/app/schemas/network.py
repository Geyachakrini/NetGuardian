from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class TelemetryCreateRequest(BaseModel):
    source: str = Field(default="live_browser", pattern="^(live_browser|simulated)$")
    is_simulated: bool = False
    latency_ms: float = Field(..., ge=0.0, le=60000.0)
    jitter_ms: float = Field(default=0.0, ge=0.0, le=30000.0)
    throughput_mbps: float = Field(..., ge=0.0, le=10000.0)
    success_rate: float = Field(default=100.0, ge=0.0, le=100.0)
    failure_rate: float = Field(default=0.0, ge=0.0, le=100.0)
    packet_loss_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    is_online: bool = True
    effective_connection_type: Optional[str] = Field(default=None, max_length=24)
    sample_window_size: int = Field(default=1, ge=1, le=500)


class TelemetrySampleResponse(BaseModel):
    id: int
    source: str
    is_simulated: bool
    latency_ms: float
    jitter_ms: float
    throughput_mbps: float
    success_rate: float
    failure_rate: float
    packet_loss_pct: float
    is_online: bool
    effective_connection_type: Optional[str] = None
    sample_window_size: int
    recorded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NetworkStatusResponse(BaseModel):
    has_data: bool
    source: str
    is_simulated: bool
    network_state: str
    is_online: bool
    latency_ms: Optional[float] = None
    jitter_ms: Optional[float] = None
    throughput_mbps: Optional[float] = None
    success_rate: Optional[float] = None
    failure_rate: Optional[float] = None
    packet_loss_pct: Optional[float] = None
    effective_connection_type: Optional[str] = None
    rolling_avg_latency_ms: Optional[float] = None
    rolling_avg_throughput_mbps: Optional[float] = None
    sample_count: int
    last_recorded_at: Optional[datetime] = None


class PingResponse(BaseModel):
    ok: bool
    server_time: datetime
    payload_padding: str

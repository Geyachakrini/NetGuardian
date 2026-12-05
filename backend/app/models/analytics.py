from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PerformanceMetric(Base):
    """Stores measured benchmark comparisons between Normal and NetGuardian Adaptive modes."""

    __tablename__ = "performance_metrics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    scenario_name: Mapped[str] = mapped_column(String(64), nullable=False)
    mode: Mapped[str] = mapped_column(String(32), nullable=False)  # normal | adaptive
    failed_requests: Mapped[int] = mapped_column(Integer, nullable=False)
    total_requests: Mapped[int] = mapped_column(Integer, nullable=False)
    task_completion_ms: Mapped[float] = mapped_column(Float, nullable=False)
    resource_availability_pct: Mapped[float] = mapped_column(Float, nullable=False)
    data_transferred_kb: Mapped[float] = mapped_column(Float, nullable=False)
    sync_recovery_ms: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

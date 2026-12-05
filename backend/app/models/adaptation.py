from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AdaptationEvent(Base):
    """Audit log of every adaptive policy decision and state transition."""

    __tablename__ = "adaptation_events"
    __table_args__ = (
        Index("ix_adaptation_events_time", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    previous_mode: Mapped[str] = mapped_column(String(24), nullable=False)
    new_mode: Mapped[str] = mapped_column(String(24), nullable=False)
    trigger_reason: Mapped[str] = mapped_column(Text, nullable=False)
    degradation_probability: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    media_quality: Mapped[str] = mapped_column(String(16), nullable=False)
    prefetch_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    defer_non_critical_api: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sync_interval_seconds: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

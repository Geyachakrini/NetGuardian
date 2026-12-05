from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class NetworkPrediction(Base):
    """Stores short-term degradation predictions separately from observed telemetry."""

    __tablename__ = "network_predictions"
    __table_args__ = (
        Index("ix_network_predictions_sim_time", "is_simulated", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    source: Mapped[str] = mapped_column(String(32), default="live_browser", nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    current_state: Mapped[str] = mapped_column(String(24), nullable=False)
    predicted_state: Mapped[str] = mapped_column(String(24), nullable=False)
    degradation_probability: Mapped[float] = mapped_column(Float, nullable=False)
    risk_level: Mapped[str] = mapped_column(String(16), nullable=False)
    prediction_horizon_seconds: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    model_version: Mapped[str] = mapped_column(String(48), nullable=False)
    used_ml_model: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    top_features_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

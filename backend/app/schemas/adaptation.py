from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class PolicyEvaluateRequest(BaseModel):
    current_state: str = Field(..., pattern="^(NORMAL|DEGRADING|CRITICAL|OFFLINE)$")
    predicted_state: str = Field(..., pattern="^(NORMAL|DEGRADING|CRITICAL|OFFLINE)$")
    degradation_probability: float = Field(..., ge=0.0, le=1.0)
    is_online: bool = True
    is_simulated: bool = False
    cooldown_seconds: int = Field(default=12, ge=0, le=120)


class AdaptationPolicyState(BaseModel):
    active_mode: str
    media_quality: str
    prefetch_enabled: bool
    defer_non_critical_api: bool
    offline_first_execution: bool
    sync_interval_seconds: int
    cooldown_active: bool
    cooldown_remaining_seconds: int
    last_transition_reason: str
    updated_at: datetime


class AdaptationEventItem(BaseModel):
    id: int
    previous_mode: str
    new_mode: str
    trigger_reason: str
    degradation_probability: float
    media_quality: str
    prefetch_enabled: bool
    defer_non_critical_api: bool
    sync_interval_seconds: int
    is_simulated: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdaptationStatusResponse(BaseModel):
    policy: AdaptationPolicyState
    recent_events: List[AdaptationEventItem]

from datetime import datetime, timezone
from typing import Dict, Tuple
from sqlalchemy.orm import Session

from app.models.adaptation import AdaptationEvent
from app.schemas.adaptation import (
    AdaptationEventItem,
    AdaptationPolicyState,
    AdaptationStatusResponse,
    PolicyEvaluateRequest,
)

MODE_SEVERITY: Dict[str, int] = {
    "NORMAL": 0,
    "DEGRADING": 1,
    "CRITICAL": 2,
    "OFFLINE": 3,
}

MODE_POLICIES: Dict[str, Dict[str, object]] = {
    "NORMAL": {
        "media_quality": "1080p",
        "prefetch_enabled": False,
        "defer_non_critical_api": False,
        "offline_first_execution": False,
        "sync_interval_seconds": 10,
    },
    "DEGRADING": {
        "media_quality": "720p",
        "prefetch_enabled": True,
        "defer_non_critical_api": False,
        "offline_first_execution": False,
        "sync_interval_seconds": 20,
    },
    "CRITICAL": {
        "media_quality": "480p",
        "prefetch_enabled": True,
        "defer_non_critical_api": True,
        "offline_first_execution": True,
        "sync_interval_seconds": 45,
    },
    "OFFLINE": {
        "media_quality": "480p",
        "prefetch_enabled": False,
        "defer_non_critical_api": True,
        "offline_first_execution": True,
        "sync_interval_seconds": 60,
    },
}


def _compute_target_mode(payload: PolicyEvaluateRequest) -> Tuple[str, str]:
    if not payload.is_online or payload.current_state == "OFFLINE":
        return "OFFLINE", "Client offline or origin unreachable"
    if (
        payload.current_state == "CRITICAL"
        or payload.predicted_state == "CRITICAL"
        or payload.degradation_probability >= 0.72
    ):
        return (
            "CRITICAL",
            f"Predicted/observed critical risk ({payload.degradation_probability*100:.0f}%)",
        )
    if (
        payload.current_state == "DEGRADING"
        or payload.predicted_state == "DEGRADING"
        or payload.degradation_probability >= 0.42
    ):
        return (
            "DEGRADING",
            f"Proactive degradation warning ({payload.degradation_probability*100:.0f}%)",
        )
    return "NORMAL", "Healthy connectivity and low degradation risk"


def _build_policy_state(
    mode: str,
    reason: str,
    updated_at: datetime,
    cooldown_active: bool = False,
    cooldown_remaining: int = 0,
) -> AdaptationPolicyState:
    cfg = MODE_POLICIES[mode]
    return AdaptationPolicyState(
        active_mode=mode,
        media_quality=str(cfg["media_quality"]),
        prefetch_enabled=bool(cfg["prefetch_enabled"]),
        defer_non_critical_api=bool(cfg["defer_non_critical_api"]),
        offline_first_execution=bool(cfg["offline_first_execution"]),
        sync_interval_seconds=int(cfg["sync_interval_seconds"]),
        cooldown_active=cooldown_active,
        cooldown_remaining_seconds=cooldown_remaining,
        last_transition_reason=reason,
        updated_at=updated_at,
    )


def evaluate_adaptation_policy(
    db: Session, payload: PolicyEvaluateRequest
) -> AdaptationStatusResponse:
    """Evaluate policy with prediction awareness, hysteresis, and recovery cooldown."""
    now = datetime.now(timezone.utc)
    latest_event = (
        db.query(AdaptationEvent)
        .order_by(AdaptationEvent.created_at.desc(), AdaptationEvent.id.desc())
        .first()
    )

    previous_mode = latest_event.new_mode if latest_event else "NORMAL"
    target_mode, reason = _compute_target_mode(payload)

    prev_sev = MODE_SEVERITY.get(previous_mode, 0)
    target_sev = MODE_SEVERITY.get(target_mode, 0)

    cooldown_active = False
    cooldown_remaining = 0
    final_mode = target_mode
    final_reason = reason

    if target_sev < prev_sev and latest_event is not None:
        last_time = latest_event.created_at
        if last_time.tzinfo is None:
            last_time = last_time.replace(tzinfo=timezone.utc)
        elapsed = (now - last_time).total_seconds()
        if elapsed < payload.cooldown_seconds:
            # Cooldown prevents premature step-down oscillation
            final_mode = previous_mode
            cooldown_active = True
            cooldown_remaining = max(1, int(round(payload.cooldown_seconds - elapsed)))
            final_reason = f"Holding {previous_mode} during {cooldown_remaining}s recovery cooldown"
        else:
            # Hysteresis: require probability < 0.30 to return to NORMAL, otherwise step down one level
            if previous_mode in ("OFFLINE", "CRITICAL") and target_mode == "NORMAL":
                final_mode = "DEGRADING"
                final_reason = "Gradual recovery step-down to DEGRADING before NORMAL"
            elif target_mode == "NORMAL" and payload.degradation_probability >= 0.30:
                final_mode = previous_mode
                final_reason = "Hysteresis: waiting for degradation risk below 30%"

    if final_mode != previous_mode:
        cfg = MODE_POLICIES[final_mode]
        event = AdaptationEvent(
            previous_mode=previous_mode,
            new_mode=final_mode,
            trigger_reason=final_reason,
            degradation_probability=round(payload.degradation_probability, 4),
            media_quality=str(cfg["media_quality"]),
            prefetch_enabled=bool(cfg["prefetch_enabled"]),
            defer_non_critical_api=bool(cfg["defer_non_critical_api"]),
            sync_interval_seconds=int(cfg["sync_interval_seconds"]),
            is_simulated=payload.is_simulated,
        )
        db.add(event)
        db.commit()
        db.refresh(event)

    return get_adaptation_status(
        db,
        override_policy=_build_policy_state(
            final_mode,
            final_reason,
            now,
            cooldown_active=cooldown_active,
            cooldown_remaining=cooldown_remaining,
        ),
    )


def get_adaptation_status(
    db: Session,
    limit: int = 20,
    override_policy: AdaptationPolicyState | None = None,
) -> AdaptationStatusResponse:
    events = (
        db.query(AdaptationEvent)
        .order_by(AdaptationEvent.created_at.desc(), AdaptationEvent.id.desc())
        .limit(limit)
        .all()
    )

    if override_policy is not None:
        policy = override_policy
    elif events:
        latest = events[0]
        last_time = latest.created_at
        if last_time.tzinfo is None:
            last_time = last_time.replace(tzinfo=timezone.utc)
        policy = _build_policy_state(latest.new_mode, latest.trigger_reason, last_time)
    else:
        policy = _build_policy_state(
            "NORMAL",
            "Initial baseline state",
            datetime.now(timezone.utc),
        )

    return AdaptationStatusResponse(
        policy=policy,
        recent_events=[AdaptationEventItem.model_validate(e) for e in events],
    )

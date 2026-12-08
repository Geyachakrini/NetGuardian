from typing import Dict, List, Tuple
from sqlalchemy.orm import Session

from app.models.learning import Lesson
from app.schemas.resources import (
    PrefetchPlanItem,
    PrefetchPlanRequest,
    PrefetchPlanResponse,
    ResourceItem,
)
from app.services.generate_lecture_media import MEDIA_DIR

PRIORITY_RANK: Dict[str, int] = {
    "critical": 0,
    "high": 1,
    "medium": 2,
    "low": 3,
}

MEDIA_VARIANT_SPECS: List[Tuple[str, str, str, int, int]] = [
    ("480p", "480p Low-Bandwidth MP4 (Audio + Slides)", "medium", 7200, 2273),
    ("720p", "720p Adaptive MP4 (Audio + Slides)", "low", 7200, 3255),
    ("1080p", "1080p High Quality MP4 (Audio + Slides)", "low", 3600, 4150),
]


def _media_size_kb(lesson_id: int, quality: str, fallback_kb: int) -> int:
    mp4_path = MEDIA_DIR / f"lesson_{lesson_id}_{quality}.mp4"
    if mp4_path.exists():
        return max(1, mp4_path.stat().st_size // 1024)
    return fallback_kb


def build_resource_catalog(db: Session) -> List[ResourceItem]:
    """Build prioritized learning + adaptive media resource catalog from lessons."""
    lessons = db.query(Lesson).order_by(Lesson.course_id.asc(), Lesson.order_index.asc()).all()
    resources: List[ResourceItem] = []

    for lesson in lessons:
        resources.append(
            ResourceItem(
                id=f"lesson-{lesson.id}-bundle",
                title=f"Lesson {lesson.order_index}: {lesson.title} (Text & Notes)",
                resource_type="lesson_bundle",
                priority=lesson.priority,
                size_kb=lesson.estimated_size_kb,
                ttl_seconds=86400,
                url=f"/api/lessons?course_id={lesson.course_id}",
                lesson_id=lesson.id,
            )
        )
        resources.append(
            ResourceItem(
                id=f"lesson-{lesson.id}-quiz",
                title=f"Lesson {lesson.order_index} Checkpoint Quiz Pack",
                resource_type="quiz",
                priority="high" if lesson.priority == "critical" else "medium",
                size_kb=120,
                ttl_seconds=86400,
                url=f"/api/lessons?course_id={lesson.course_id}",
                lesson_id=lesson.id,
            )
        )
        for quality, label, base_priority, ttl_seconds, fallback_kb in MEDIA_VARIANT_SPECS:
            variant_priority = (
                "high"
                if quality == "480p" and lesson.priority == "critical"
                else base_priority
            )
            resources.append(
                ResourceItem(
                    id=f"lesson-{lesson.id}-media-{quality}",
                    title=f"Lesson {lesson.order_index}: {lesson.title} ({label})",
                    resource_type="media_segment",
                    priority=variant_priority,
                    size_kb=_media_size_kb(lesson.id, quality, fallback_kb),
                    ttl_seconds=ttl_seconds,
                    url=f"/api/resources/media/{quality}?lesson_id={lesson.id}&course_id={lesson.course_id}",
                    lesson_id=lesson.id,
                    quality=quality,
                )
            )

    return resources


def compute_prefetch_plan(
    db: Session, payload: PrefetchPlanRequest
) -> PrefetchPlanResponse:
    """
    Select resources to prefetch based on adaptation mode, priority, and storage budget.
    """
    catalog = build_resource_catalog(db)
    sorted_catalog = sorted(
        catalog,
        key=lambda r: (PRIORITY_RANK.get(r.priority, 9), r.size_kb),
    )

    cached_set = set(payload.already_cached_ids)
    used_kb = 0
    selected_count = 0
    plan_items: List[PrefetchPlanItem] = []

    for res in sorted_catalog:
        if res.id in cached_set:
            plan_items.append(
                PrefetchPlanItem(
                    resource=res,
                    action="skip_cached",
                    reason="Already cached locally",
                )
            )
            continue

        if payload.mode == "OFFLINE":
            plan_items.append(
                PrefetchPlanItem(
                    resource=res,
                    action="defer_mode",
                    reason="Offline mode: using existing local cache only",
                )
            )
            continue

        if payload.mode == "NORMAL" and res.priority in ("medium", "low"):
            plan_items.append(
                PrefetchPlanItem(
                    resource=res,
                    action="defer_mode",
                    reason="Normal mode: on-demand loading for medium/low priority assets",
                )
            )
            continue

        if payload.mode == "CRITICAL" and res.priority == "low":
            plan_items.append(
                PrefetchPlanItem(
                    resource=res,
                    action="defer_mode",
                    reason="Critical mode: deferring low-priority high-bandwidth assets",
                )
            )
            continue

        if used_kb + res.size_kb > payload.max_budget_kb:
            plan_items.append(
                PrefetchPlanItem(
                    resource=res,
                    action="defer_budget",
                    reason=f"Exceeds {payload.max_budget_kb} KB prefetch budget",
                )
            )
            continue

        used_kb += res.size_kb
        selected_count += 1
        plan_items.append(
            PrefetchPlanItem(
                resource=res,
                action="prefetch",
                reason=f"Prioritized ({res.priority}) for {payload.mode} readiness",
            )
        )

    return PrefetchPlanResponse(
        mode=payload.mode,
        max_budget_kb=payload.max_budget_kb,
        selected_count=selected_count,
        selected_size_kb=used_kb,
        items=plan_items,
    )

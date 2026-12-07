from typing import Dict, List
from sqlalchemy.orm import Session

from app.models.learning import Lesson
from app.schemas.resources import (
    PrefetchPlanItem,
    PrefetchPlanRequest,
    PrefetchPlanResponse,
    ResourceItem,
)

PRIORITY_RANK: Dict[str, int] = {
    "critical": 0,
    "high": 1,
    "medium": 2,
    "low": 3,
}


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

    # Adaptive video media variants (distinct actual downloadable assets)
    resources.extend(
        [
            ResourceItem(
                id="media-lesson-480p",
                title="Lecture Video Stream (480p Low-Bandwidth MP4)",
                resource_type="media_segment",
                priority="high",
                size_kb=2273,
                ttl_seconds=7200,
                url="/api/resources/media/480p",
                quality="480p",
            ),
            ResourceItem(
                id="media-lesson-720p",
                title="Lecture Video Stream (720p Adaptive MP4)",
                resource_type="media_segment",
                priority="medium",
                size_kb=3255,
                ttl_seconds=7200,
                url="/api/resources/media/720p",
                quality="720p",
            ),
            ResourceItem(
                id="media-lesson-1080p",
                title="Lecture Video Stream (1080p High Quality MP4)",
                resource_type="media_segment",
                priority="low",
                size_kb=4150,
                ttl_seconds=3600,
                url="/api/resources/media/1080p",
                quality="1080p",
            ),
        ]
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

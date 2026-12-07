from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.resources import PrefetchPlanRequest, PrefetchPlanResponse, ResourceItem
from app.services.generate_lecture_media import (
    LESSON_SPECS,
    MEDIA_DIR,
    generate_lesson_videos,
)
from app.services.resource_manager import build_resource_catalog, compute_prefetch_plan

router = APIRouter(prefix="/resources", tags=["Resource Manager & Adaptive Media"])

VALID_QUALITIES = {"480p", "720p", "1080p"}


@router.get("", response_model=List[ResourceItem])
def list_resources(db: Session = Depends(get_db)) -> List[ResourceItem]:
    return build_resource_catalog(db)


@router.post("/prefetch", response_model=PrefetchPlanResponse)
def plan_prefetch(
    payload: PrefetchPlanRequest,
    db: Session = Depends(get_db),
) -> PrefetchPlanResponse:
    return compute_prefetch_plan(db, payload)


@router.get("/media/{quality}")
def fetch_adaptive_media_segment(
    quality: str,
    lesson_id: Optional[int] = Query(default=None, ge=1, le=50),
    course_id: int = Query(default=1, ge=1, le=20),
) -> FileResponse:
    """
    Stream lesson-specific narrated H.264 + AAC MP4 lecture videos in 1080p, 720p, or 480p.
    """
    if quality not in VALID_QUALITIES:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unsupported media quality. Use 1080p, 720p, or 480p.",
        )

    effective_lid = lesson_id if (lesson_id is not None and lesson_id in LESSON_SPECS) else None
    if effective_lid is not None:
        mp4_path = MEDIA_DIR / f"lesson_{effective_lid}_{quality}.mp4"
        if not mp4_path.exists():
            generate_lesson_videos(effective_lid)
    else:
        effective_cid = course_id if course_id in (1, 2, 3, 4) else 1
        course_path = MEDIA_DIR / f"course_{effective_cid}_{quality}.mp4"
        if course_path.exists():
            mp4_path = course_path
        else:
            mp4_path = MEDIA_DIR / f"lesson_1_{quality}.mp4"
            if not mp4_path.exists():
                generate_lesson_videos(1)

    return FileResponse(
        path=mp4_path,
        media_type="video/mp4",
        headers={
            "Cache-Control": "no-cache",
            "X-NetGuardian-Quality": quality,
            "X-NetGuardian-Lesson": str(effective_lid or 1),
        },
    )

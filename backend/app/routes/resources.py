from typing import List
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.resources import PrefetchPlanRequest, PrefetchPlanResponse, ResourceItem
from app.services.resource_manager import build_resource_catalog, compute_prefetch_plan

router = APIRouter(prefix="/resources", tags=["Resource Manager & Adaptive Media"])

MEDIA_PROFILES = {
    "480p": {
        "width": 854,
        "height": 480,
        "bitrate_kbps": 650,
        "target_bytes": 96 * 1024,
        "label": "480p Low-Bandwidth Stream",
    },
    "720p": {
        "width": 1280,
        "height": 720,
        "bitrate_kbps": 1500,
        "target_bytes": 220 * 1024,
        "label": "720p Adaptive HD Stream",
    },
    "1080p": {
        "width": 1920,
        "height": 1080,
        "bitrate_kbps": 3200,
        "target_bytes": 480 * 1024,
        "label": "1080p Full HD Stream",
    },
}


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
def fetch_adaptive_media_segment(quality: str) -> Response:
    """
    Serve distinct-size media segment payloads for 1080p, 720p, and 480p
    so adaptive quality switching transfers genuinely different byte volumes.
    """
    profile = MEDIA_PROFILES.get(quality)
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unsupported media quality. Use 1080p, 720p, or 480p.",
        )

    import json

    metadata = {
        "quality": quality,
        "width": profile["width"],
        "height": profile["height"],
        "bitrate_kbps": profile["bitrate_kbps"],
        "label": profile["label"],
        "duration_seconds": 30,
        "chapters": [
            {"t": 0, "title": "Network Telemetry & RTT"},
            {"t": 10, "title": "Random Forest Risk Horizon"},
            {"t": 20, "title": "Proactive Prefetch & Recovery"},
        ],
    }
    base_json = json.dumps(metadata)
    pad_len = max(0, int(profile["target_bytes"]) - len(base_json) - 32)
    payload = json.dumps({**metadata, "segment_stream_data": "M" * pad_len})
    return Response(
        content=payload,
        media_type="application/json",
        headers={
            "Cache-Control": "public, max-age=3600",
            "X-NetGuardian-Quality": quality,
        },
    )

from typing import List, Optional
from pydantic import BaseModel, Field


class ResourceItem(BaseModel):
    id: str
    title: str
    resource_type: str  # lesson_bundle | notes | diagram | quiz | media_segment
    priority: str  # critical | high | medium | low
    size_kb: int
    ttl_seconds: int
    url: str
    quality: Optional[str] = None
    lesson_id: Optional[int] = None


class PrefetchPlanRequest(BaseModel):
    mode: str = Field(..., pattern="^(NORMAL|DEGRADING|CRITICAL|OFFLINE)$")
    max_budget_kb: int = Field(default=3000, ge=256, le=50000)
    already_cached_ids: List[str] = Field(default_factory=list)


class PrefetchPlanItem(BaseModel):
    resource: ResourceItem
    action: str  # prefetch | skip_cached | defer_budget | defer_mode
    reason: str


class PrefetchPlanResponse(BaseModel):
    mode: str
    max_budget_kb: int
    selected_count: int
    selected_size_kb: int
    items: List[PrefetchPlanItem]

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class SyncOperationInput(BaseModel):
    idempotency_key: str = Field(..., min_length=4, max_length=128)
    operation_type: str = Field(..., pattern="^(progress_update|quiz_submit|note_save)$")
    payload: Dict[str, Any]
    client_version: Optional[int] = Field(default=None, ge=1)


class SyncBatchRequest(BaseModel):
    operations: List[SyncOperationInput] = Field(..., min_length=1, max_length=100)


class SyncOperationResult(BaseModel):
    idempotency_key: str
    status: str  # completed | already_processed | conflict | failed
    server_version: Optional[int] = None
    detail: str


class SyncBatchResponse(BaseModel):
    processed_count: int
    completed_count: int
    conflict_count: int
    failed_count: int
    results: List[SyncOperationResult]


class SyncRecordItem(BaseModel):
    id: int
    idempotency_key: str
    operation_type: str
    status: str
    resource_id: Optional[int] = None
    client_version: Optional[int] = None
    server_version: Optional[int] = None
    detail: str
    processed_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SyncStatusResponse(BaseModel):
    total_processed: int
    completed_count: int
    conflict_count: int
    failed_count: int
    last_synced_at: Optional[datetime] = None
    recent_operations: List[SyncRecordItem]

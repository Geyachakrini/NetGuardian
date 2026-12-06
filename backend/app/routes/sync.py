from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database import get_db
from app.models.learning import User
from app.schemas.sync import SyncBatchRequest, SyncBatchResponse, SyncStatusResponse
from app.services.sync_service import get_sync_status, process_sync_batch

router = APIRouter(prefix="/sync", tags=["Synchronization"])


@router.post("", response_model=SyncBatchResponse)
def sync_operations(
    payload: SyncBatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SyncBatchResponse:
    return process_sync_batch(db, payload, user=current_user)


@router.get("/status", response_model=SyncStatusResponse)
def sync_status(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> SyncStatusResponse:
    return get_sync_status(db, limit=limit)

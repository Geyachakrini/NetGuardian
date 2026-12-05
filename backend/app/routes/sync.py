from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.sync import SyncBatchRequest, SyncBatchResponse, SyncStatusResponse
from app.services.sync_service import get_sync_status, process_sync_batch

router = APIRouter(prefix="/sync", tags=["Synchronization"])


@router.post("", response_model=SyncBatchResponse)
def sync_operations(
    payload: SyncBatchRequest,
    db: Session = Depends(get_db),
) -> SyncBatchResponse:
    return process_sync_batch(db, payload)


@router.get("/status", response_model=SyncStatusResponse)
def sync_status(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> SyncStatusResponse:
    return get_sync_status(db, limit=limit)

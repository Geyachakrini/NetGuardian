import json
from datetime import datetime, timezone
from typing import List
from sqlalchemy.orm import Session

from app.models.learning import Lesson, User, UserProgress
from app.models.sync import SyncOperationRecord
from app.schemas.sync import (
    SyncBatchRequest,
    SyncBatchResponse,
    SyncOperationResult,
    SyncRecordItem,
    SyncStatusResponse,
)
from app.services.quiz_bank import get_quiz_questions_for_lesson


def process_sync_batch(
    db: Session, batch: SyncBatchRequest, user: User | None = None
) -> SyncBatchResponse:
    """
    Process queued client operations idempotently with version-based conflict detection.
    """
    if user is None:
        user = db.query(User).order_by(User.id.asc()).first()
    results: List[SyncOperationResult] = []
    completed_count = 0
    conflict_count = 0
    failed_count = 0

    for op in batch.operations:
        existing = (
            db.query(SyncOperationRecord)
            .filter(SyncOperationRecord.idempotency_key == op.idempotency_key)
            .first()
        )
        if existing is not None:
            results.append(
                SyncOperationResult(
                    idempotency_key=op.idempotency_key,
                    status="already_processed",
                    server_version=existing.server_version,
                    detail="Duplicate request ignored via idempotency key.",
                )
            )
            completed_count += 1
            continue

        if user is None:
            results.append(
                SyncOperationResult(
                    idempotency_key=op.idempotency_key,
                    status="failed",
                    detail="No active user profile found.",
                )
            )
            failed_count += 1
            continue

        lesson_id = op.payload.get("lesson_id")
        lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first() if lesson_id else None
        if lesson is None:
            rec = SyncOperationRecord(
                idempotency_key=op.idempotency_key,
                operation_type=op.operation_type,
                status="failed",
                resource_id=lesson_id,
                client_version=op.client_version,
                detail="Referenced lesson not found.",
            )
            db.add(rec)
            db.commit()
            results.append(
                SyncOperationResult(
                    idempotency_key=op.idempotency_key,
                    status="failed",
                    detail="Referenced lesson not found.",
                )
            )
            failed_count += 1
            continue

        progress = (
            db.query(UserProgress)
            .filter(UserProgress.user_id == user.id, UserProgress.lesson_id == lesson.id)
            .first()
        )
        now = datetime.now(timezone.utc)

        if progress is not None and op.client_version is not None and op.client_version < progress.version:
            rec = SyncOperationRecord(
                idempotency_key=op.idempotency_key,
                operation_type=op.operation_type,
                status="conflict",
                resource_id=lesson.id,
                client_version=op.client_version,
                server_version=progress.version,
                detail=f"Version conflict: client v{op.client_version} < server v{progress.version}.",
            )
            db.add(rec)
            db.commit()
            results.append(
                SyncOperationResult(
                    idempotency_key=op.idempotency_key,
                    status="conflict",
                    server_version=progress.version,
                    detail=rec.detail,
                )
            )
            conflict_count += 1
            continue

        quiz_answers = op.payload.get("quiz_answers")
        selected_answer = op.payload.get("selected_quiz_answer")
        computed_score = None
        if isinstance(quiz_answers, list) and len(quiz_answers) > 0:
            questions = get_quiz_questions_for_lesson(
                lesson.id,
                lesson.quiz_question,
                json.loads(lesson.quiz_options_json),
                lesson.quiz_correct_index,
            )
            correct_count = sum(
                1
                for idx, q in enumerate(questions)
                if idx < len(quiz_answers) and quiz_answers[idx] == q["correct_index"]
            )
            computed_score = round((correct_count / max(1, len(questions))) * 100)
            selected_answer = int(quiz_answers[0])
        elif selected_answer is not None:
            selected_answer = int(selected_answer)
            computed_score = 100 if selected_answer == lesson.quiz_correct_index else 0

        if progress is None:
            progress = UserProgress(
                user_id=user.id,
                lesson_id=lesson.id,
                completed=bool(op.payload.get("completed", False)),
                progress_percent=int(op.payload.get("progress_percent", 0)),
                notes=str(op.payload.get("notes", "")),
                selected_quiz_answer=selected_answer,
                quiz_score=computed_score,
                version=1,
                last_accessed_at=now,
                updated_at=now,
            )
            db.add(progress)
        else:
            if "completed" in op.payload and op.payload["completed"] is not None:
                progress.completed = bool(op.payload["completed"])
            if "progress_percent" in op.payload and op.payload["progress_percent"] is not None:
                progress.progress_percent = int(op.payload["progress_percent"])
            if "notes" in op.payload and op.payload["notes"] is not None:
                progress.notes = str(op.payload["notes"])
            if computed_score is not None:
                progress.selected_quiz_answer = selected_answer
                progress.quiz_score = computed_score
            progress.version += 1
            progress.last_accessed_at = now
            progress.updated_at = now

        db.flush()
        rec = SyncOperationRecord(
            idempotency_key=op.idempotency_key,
            operation_type=op.operation_type,
            status="completed",
            resource_id=lesson.id,
            client_version=op.client_version,
            server_version=progress.version,
            detail="Synchronized successfully.",
        )
        db.add(rec)
        db.commit()

        results.append(
            SyncOperationResult(
                idempotency_key=op.idempotency_key,
                status="completed",
                server_version=progress.version,
                detail="Synchronized successfully.",
            )
        )
        completed_count += 1

    return SyncBatchResponse(
        processed_count=len(results),
        completed_count=completed_count,
        conflict_count=conflict_count,
        failed_count=failed_count,
        results=results,
    )


def get_sync_status(db: Session, limit: int = 20) -> SyncStatusResponse:
    total = db.query(SyncOperationRecord).count()
    completed = db.query(SyncOperationRecord).filter(SyncOperationRecord.status == "completed").count()
    conflicts = db.query(SyncOperationRecord).filter(SyncOperationRecord.status == "conflict").count()
    failed = db.query(SyncOperationRecord).filter(SyncOperationRecord.status == "failed").count()
    recent = (
        db.query(SyncOperationRecord)
        .order_by(SyncOperationRecord.processed_at.desc(), SyncOperationRecord.id.desc())
        .limit(limit)
        .all()
    )
    last_synced_at = recent[0].processed_at if recent else None
    return SyncStatusResponse(
        total_processed=total,
        completed_count=completed,
        conflict_count=conflicts,
        failed_count=failed,
        last_synced_at=last_synced_at,
        recent_operations=[SyncRecordItem.model_validate(r) for r in recent],
    )

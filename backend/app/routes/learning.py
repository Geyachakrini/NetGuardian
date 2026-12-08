import json
import re
import subprocess
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
import imageio_ffmpeg

from app.core.deps import get_current_user, get_optional_user
from app.database import get_db
from app.models.learning import Course, Lesson, User, UserProgress
from app.schemas.learning import (
    CourseDetail,
    CourseSummary,
    LessonBase,
    ProgressItem,
    ProgressUpdateRequest,
    QuizQuestionItem,
    UserProfile,
)
from app.services.generate_lecture_media import MEDIA_DIR
from app.services.quiz_bank import get_quiz_questions_for_lesson

router = APIRouter(tags=["Learning"])

_DURATION_CACHE: Dict[int, Tuple[float, int]] = {}


def _get_lesson_video_duration_seconds(lesson_id: int) -> Optional[int]:
    mp4_path = MEDIA_DIR / f"lesson_{lesson_id}_480p.mp4"
    if not mp4_path.exists():
        return None
    mtime = mp4_path.stat().st_mtime
    cached = _DURATION_CACHE.get(lesson_id)
    if cached and cached[0] == mtime:
        return cached[1]
    try:
        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        proc = subprocess.run(
            [ffmpeg_exe, "-i", str(mp4_path)],
            capture_output=True,
            text=True,
            timeout=5,
        )
        match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
        if match:
            hours, mins, secs = int(match.group(1)), int(match.group(2)), float(match.group(3))
            total_seconds = max(1, round(hours * 3600 + mins * 60 + secs))
            _DURATION_CACHE[lesson_id] = (mtime, total_seconds)
            return total_seconds
    except Exception:
        return None
    return None


def _serialize_lesson(lesson: Lesson) -> LessonBase:
    primary_options = json.loads(lesson.quiz_options_json)
    questions = get_quiz_questions_for_lesson(
        lesson.id,
        lesson.quiz_question,
        primary_options,
        lesson.quiz_correct_index,
    )
    actual_seconds = _get_lesson_video_duration_seconds(lesson.id)
    effective_minutes = (
        max(1, round(actual_seconds / 60))
        if actual_seconds is not None
        else lesson.duration_minutes
    )
    return LessonBase(
        id=lesson.id,
        course_id=lesson.course_id,
        order_index=lesson.order_index,
        title=lesson.title,
        summary=lesson.summary,
        content_markdown=lesson.content_markdown,
        duration_minutes=effective_minutes,
        duration_seconds=actual_seconds,
        estimated_size_kb=lesson.estimated_size_kb,
        priority=lesson.priority,
        quiz_question=lesson.quiz_question,
        quiz_options=primary_options,
        quiz_correct_index=lesson.quiz_correct_index,
        quiz_questions=[QuizQuestionItem(**q) for q in questions],
    )


@router.get("/profile", response_model=UserProfile)
def get_profile(current_user: User = Depends(get_current_user)) -> UserProfile:
    return UserProfile.model_validate(current_user)


@router.get("/courses", response_model=List[CourseSummary])
def list_courses(
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> List[CourseSummary]:
    courses = db.query(Course).options(joinedload(Course.lessons)).order_by(Course.id.asc()).all()
    progress_rows = (
        db.query(UserProgress).filter(UserProgress.user_id == current_user.id).all()
        if current_user is not None
        else []
    )
    progress_by_lesson = {row.lesson_id: row for row in progress_rows}

    result: List[CourseSummary] = []
    for course in courses:
        total_lessons = len(course.lessons)
        completed_count = sum(
            1 for lesson in course.lessons if progress_by_lesson.get(lesson.id) and progress_by_lesson[lesson.id].completed
        )
        if total_lessons > 0:
            avg_pct = round(
                sum(
                    progress_by_lesson[lesson.id].progress_percent if lesson.id in progress_by_lesson else 0
                    for lesson in course.lessons
                )
                / total_lessons
            )
        else:
            avg_pct = 0

        result.append(
            CourseSummary(
                id=course.id,
                slug=course.slug,
                title=course.title,
                description=course.description,
                instructor=course.instructor,
                category=course.category,
                difficulty=course.difficulty,
                estimated_hours=course.estimated_hours,
                lesson_count=total_lessons,
                completed_lessons=completed_count,
                progress_percent=avg_pct,
            )
        )
    return result


@router.get("/courses/{course_id}", response_model=CourseDetail)
def get_course_detail(
    course_id: int,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> CourseDetail:
    course = (
        db.query(Course)
        .options(joinedload(Course.lessons))
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

    progress_rows = (
        db.query(UserProgress).filter(UserProgress.user_id == current_user.id).all()
        if current_user is not None
        else []
    )
    progress_by_lesson = {row.lesson_id: row for row in progress_rows}

    total_lessons = len(course.lessons)
    completed_count = sum(
        1 for lesson in course.lessons if progress_by_lesson.get(lesson.id) and progress_by_lesson[lesson.id].completed
    )
    avg_pct = (
        round(
            sum(
                progress_by_lesson[lesson.id].progress_percent if lesson.id in progress_by_lesson else 0
                for lesson in course.lessons
            )
            / total_lessons
        )
        if total_lessons > 0
        else 0
    )

    return CourseDetail(
        id=course.id,
        slug=course.slug,
        title=course.title,
        description=course.description,
        instructor=course.instructor,
        category=course.category,
        difficulty=course.difficulty,
        estimated_hours=course.estimated_hours,
        lesson_count=total_lessons,
        completed_lessons=completed_count,
        progress_percent=avg_pct,
        lessons=[_serialize_lesson(lesson) for lesson in course.lessons],
    )


@router.get("/lessons", response_model=List[LessonBase])
def list_lessons(course_id: int | None = None, db: Session = Depends(get_db)) -> List[LessonBase]:
    query = db.query(Lesson).order_by(Lesson.course_id.asc(), Lesson.order_index.asc())
    if course_id is not None:
        query = query.filter(Lesson.course_id == course_id)
    lessons = query.all()
    return [_serialize_lesson(lesson) for lesson in lessons]


@router.get("/progress", response_model=List[ProgressItem])
def get_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ProgressItem]:
    rows = (
        db.query(UserProgress)
        .options(joinedload(UserProgress.lesson))
        .filter(UserProgress.user_id == current_user.id)
        .order_by(UserProgress.updated_at.desc())
        .all()
    )
    return [
        ProgressItem(
            lesson_id=row.lesson_id,
            course_id=row.lesson.course_id,
            completed=row.completed,
            progress_percent=row.progress_percent,
            notes=row.notes,
            selected_quiz_answer=row.selected_quiz_answer,
            quiz_score=row.quiz_score,
            version=row.version,
            last_accessed_at=row.last_accessed_at,
            updated_at=row.updated_at,
        )
        for row in rows
    ]


@router.post("/progress", response_model=ProgressItem)
def upsert_progress(
    payload: ProgressUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgressItem:
    lesson = db.query(Lesson).filter(Lesson.id == payload.lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found.")

    record = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == current_user.id, UserProgress.lesson_id == lesson.id)
        .first()
    )
    now = datetime.now(timezone.utc)

    computed_quiz_score: int | None = None
    computed_primary_answer = payload.selected_quiz_answer
    if payload.quiz_answers is not None and len(payload.quiz_answers) > 0:
        questions = get_quiz_questions_for_lesson(
            lesson.id,
            lesson.quiz_question,
            json.loads(lesson.quiz_options_json),
            lesson.quiz_correct_index,
        )
        correct_count = sum(
            1
            for idx, q in enumerate(questions)
            if idx < len(payload.quiz_answers) and payload.quiz_answers[idx] == q["correct_index"]
        )
        computed_quiz_score = round((correct_count / max(1, len(questions))) * 100)
        computed_primary_answer = payload.quiz_answers[0]
    elif payload.selected_quiz_answer is not None:
        computed_quiz_score = 100 if payload.selected_quiz_answer == lesson.quiz_correct_index else 0

    if record is None:
        record = UserProgress(
            user_id=current_user.id,
            lesson_id=lesson.id,
            completed=payload.completed if payload.completed is not None else False,
            progress_percent=payload.progress_percent if payload.progress_percent is not None else 0,
            notes=payload.notes if payload.notes is not None else "",
            selected_quiz_answer=computed_primary_answer,
            quiz_score=computed_quiz_score,
            version=1,
            last_accessed_at=now,
            updated_at=now,
        )
        db.add(record)
    else:
        if payload.client_version is not None and payload.client_version < record.version:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Stale progress update: client version {payload.client_version} < server version {record.version}.",
            )
        if payload.completed is not None:
            record.completed = payload.completed
        if payload.progress_percent is not None:
            record.progress_percent = payload.progress_percent
        if payload.notes is not None:
            record.notes = payload.notes
        if computed_quiz_score is not None:
            record.selected_quiz_answer = computed_primary_answer
            record.quiz_score = computed_quiz_score
        record.version += 1
        record.last_accessed_at = now
        record.updated_at = now

    db.commit()
    db.refresh(record)

    return ProgressItem(
        lesson_id=record.lesson_id,
        course_id=lesson.course_id,
        completed=record.completed,
        progress_percent=record.progress_percent,
        notes=record.notes,
        selected_quiz_answer=record.selected_quiz_answer,
        quiz_score=record.quiz_score,
        version=record.version,
        last_accessed_at=record.last_accessed_at,
        updated_at=record.updated_at,
    )

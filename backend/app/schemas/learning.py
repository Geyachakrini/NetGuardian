from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class HealthResponse(BaseModel):
    status: str
    app_name: str
    environment: str
    database_connected: bool
    timestamp: datetime


class QuizQuestionItem(BaseModel):
    question: str
    options: List[str]
    correct_index: int
    explanation: str


class LessonBase(BaseModel):
    id: int
    course_id: int
    order_index: int
    title: str
    summary: str
    content_markdown: str
    duration_minutes: int
    duration_seconds: Optional[int] = None
    estimated_size_kb: int
    priority: str
    quiz_question: str
    quiz_options: List[str]
    quiz_correct_index: int
    quiz_questions: List[QuizQuestionItem] = Field(default_factory=list)


class CourseSummary(BaseModel):
    id: int
    slug: str
    title: str
    description: str
    instructor: str
    category: str
    difficulty: str
    estimated_hours: float
    lesson_count: int
    completed_lessons: int
    progress_percent: int

    model_config = ConfigDict(from_attributes=True)


class CourseDetail(CourseSummary):
    lessons: List[LessonBase]


class UserProfile(BaseModel):
    id: int
    username: str
    full_name: str
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class ProgressItem(BaseModel):
    lesson_id: int
    course_id: int
    completed: bool
    progress_percent: int
    notes: str
    selected_quiz_answer: Optional[int] = None
    quiz_score: Optional[int] = None
    version: int
    last_accessed_at: datetime
    updated_at: datetime


class ProgressUpdateRequest(BaseModel):
    lesson_id: int = Field(..., ge=1)
    completed: Optional[bool] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = None
    selected_quiz_answer: Optional[int] = Field(default=None, ge=0, le=10)
    quiz_answers: Optional[List[int]] = None
    client_version: Optional[int] = Field(default=None, ge=1)

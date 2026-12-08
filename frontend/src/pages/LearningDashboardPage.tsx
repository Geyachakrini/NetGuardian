import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  FileText,
  HardDrive,
  PlayCircle,
  Save,
} from "lucide-react";
import { AdaptiveMediaPlayer } from "../components/AdaptiveMediaPlayer";
import { LessonQuizPanel } from "../components/LessonQuizPanel";
import { useNetwork } from "../context/NetworkContext";
import { apiClient } from "../services/api";
import {
  cacheCoursesAndLessons,
  cacheServerProgress,
  saveProgressOfflineFirst,
} from "../services/syncEngine";
import { offlineDb, type LocalProgressRecord } from "../storage/db";
import type { CourseSummary, LessonItem } from "../types";

export function LearningDashboardPage() {
  const queryClient = useQueryClient();
  const { adaptationPolicy, isOnline, refreshSyncCount } = useNetwork();
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [cachedLessonIds, setCachedLessonIds] = useState<Set<number>>(new Set());
  const [localProgressList, setLocalProgressList] = useState<LocalProgressRecord[]>([]);

  const refreshLocalMeta = async () => {
    const [cachedLessons, localProgs] = await Promise.all([
      offlineDb.lessons.toArray(),
      offlineDb.progress.toArray(),
    ]);
    setCachedLessonIds(new Set(cachedLessons.map((l) => l.id)));
    setLocalProgressList(localProgs);
  };

  useEffect(() => {
    void refreshLocalMeta();
  }, []);

  const coursesQuery = useQuery<CourseSummary[]>({
    queryKey: ["courses"],
    queryFn: async () => {
      try {
        const remote = await apiClient.getCourses();
        const remoteLessons = await apiClient.getLessons();
        await cacheCoursesAndLessons(remote, remoteLessons);
        await refreshLocalMeta();
        return remote;
      } catch {
        const cached = await offlineDb.courses.toArray();
        if (cached.length > 0) return cached;
        throw new Error("Offline and no cached courses found");
      }
    },
  });

  const lessonsQuery = useQuery<LessonItem[]>({
    queryKey: ["lessons", selectedCourseId],
    enabled: selectedCourseId !== null,
    queryFn: async () => {
      try {
        const remote = await apiClient.getLessons(selectedCourseId!);
        await offlineDb.lessons.bulkPut(
          remote.map((l) => ({ ...l, cachedAt: new Date().toISOString() }))
        );
        await refreshLocalMeta();
        return remote;
      } catch {
        const cached = await offlineDb.lessons
          .where("course_id")
          .equals(selectedCourseId!)
          .sortBy("order_index");
        return cached;
      }
    },
  });

  const progressQuery = useQuery({
    queryKey: ["progress"],
    queryFn: async () => {
      try {
        const remote = await apiClient.getProgress();
        await cacheServerProgress(remote);
        await refreshLocalMeta();
        return remote;
      } catch {
        return offlineDb.progress.toArray();
      }
    },
  });

  useEffect(() => {
    if (selectedCourseId === null && coursesQuery.data && coursesQuery.data.length > 0) {
      setSelectedCourseId(coursesQuery.data[0].id);
    }
  }, [coursesQuery.data, selectedCourseId]);

  const lessons = lessonsQuery.data ?? [];

  useEffect(() => {
    if (lessons.length > 0 && !lessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(lessons[0].id);
    }
  }, [lessons, selectedLessonId]);

  const activeLesson: LessonItem | undefined = lessons.find(
    (l) => l.id === selectedLessonId
  );

  // Merge server + local progress (local_only takes precedence so offline edits remain visible)
  const mergedProgressMap = new Map<number, LocalProgressRecord>();
  for (const p of progressQuery.data ?? []) {
    mergedProgressMap.set(p.lesson_id, {
      ...p,
      syncStatus: "synced",
    });
  }
  for (const lp of localProgressList) {
    if (lp.syncStatus === "local_only" || !mergedProgressMap.has(lp.lesson_id)) {
      mergedProgressMap.set(lp.lesson_id, lp);
    }
  }

  const activeProgress = activeLesson ? mergedProgressMap.get(activeLesson.id) : undefined;

  useEffect(() => {
    if (activeLesson) {
      setNotesDraft(activeProgress?.notes ?? "");
      setSaveFeedback(null);
    }
  }, [activeLesson?.id, activeProgress?.notes]);

  const forceOfflineQueue =
    !isOnline || adaptationPolicy?.offline_first_execution === true;

  const handleSaveNotes = async () => {
    if (!activeLesson) return;
    setIsSaving(true);
    try {
      const result = await saveProgressOfflineFirst(
        {
          lesson_id: activeLesson.id,
          course_id: activeLesson.course_id,
          notes: notesDraft,
          progress_percent: Math.max(activeProgress?.progress_percent ?? 0, 50),
          client_version: activeProgress?.version,
        },
        forceOfflineQueue
      );
      await refreshLocalMeta();
      await refreshSyncCount();
      queryClient.invalidateQueries({ queryKey: ["progress"] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      setSaveFeedback(
        result.queued
          ? "Saved locally (queued for sync)"
          : "Synchronized with server"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitQuiz = async (quizAnswers: number[]) => {
    if (!activeLesson) return;
    setIsSaving(true);
    try {
      const result = await saveProgressOfflineFirst(
        {
          lesson_id: activeLesson.id,
          course_id: activeLesson.course_id,
          quiz_answers: quizAnswers,
          selected_quiz_answer: quizAnswers[0],
          completed: true,
          progress_percent: 100,
          notes: notesDraft,
          client_version: activeProgress?.version,
        },
        forceOfflineQueue
      );
      await refreshLocalMeta();
      await refreshSyncCount();
      queryClient.invalidateQueries({ queryKey: ["progress"] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      setSaveFeedback(
        result.queued
          ? "Quiz saved locally (queued for sync)"
          : "Quiz synchronized with server"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const activeLessonCached = activeLesson ? cachedLessonIds.has(activeLesson.id) : false;

  const recentProgressEntry = Array.from(mergedProgressMap.values()).sort((a, b) =>
    b.last_accessed_at.localeCompare(a.last_accessed_at)
  )[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Learning Dashboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Offline-capable courses, adaptive video, persistent notes, and queued quiz recovery.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1B2610] border border-[#2E3D1B] text-xs text-slate-300 self-start">
          {isOnline ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              <span>Online ({cachedLessonIds.size} lessons cached offline)</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-amber-400" />
              <span>Offline Mode (IndexedDB Active)</span>
            </>
          )}
        </div>
      </div>

      {/* Continue Learning Banner */}
      {recentProgressEntry && (
        <div className="rounded-xl bg-gradient-to-r from-cyan-500/10 via-slate-900 to-[#121A0B] border border-[#6B8A3A]/25 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs">
            <span className="uppercase tracking-wider text-[#9DBB5E] font-semibold">
              Continue Learning
            </span>
            <div className="text-sm text-white font-medium mt-0.5">
              Resume Lesson #{recentProgressEntry.lesson_id} ({recentProgressEntry.progress_percent}% complete)
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCourseId(recentProgressEntry.course_id);
              setSelectedLessonId(recentProgressEntry.lesson_id);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors self-start sm:self-auto"
          >
            Jump to Lesson
          </button>
        </div>
      )}

      {/* Enrolled Courses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {coursesQuery.isLoading && (
          <div className="col-span-full text-sm text-slate-400 p-6 rounded-xl bg-[#121A0B] border border-[#2E3D1B]">
            Loading courses...
          </div>
        )}
        {coursesQuery.isError && (
          <div className="col-span-full text-sm text-rose-300 p-6 rounded-xl bg-rose-950/20 border border-rose-500/30">
            Unable to load courses from backend or local IndexedDB cache.
          </div>
        )}
        {coursesQuery.data?.map((course) => {
          const isSelected = course.id === selectedCourseId;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedCourseId(course.id)}
              className={`text-left p-5 rounded-xl border transition-all ${
                isSelected
                  ? "bg-[#1B2610]/90 border-[#6B8A3A]/40 shadow-sm shadow-[#6B8A3A]/10"
                  : "bg-[#121A0B] border-[#2E3D1B]/80 hover:border-[#3A4A22]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-medium text-[#9DBB5E]">
                    {course.category} • {course.difficulty}
                  </span>
                  <h2 className="text-base font-semibold text-white mt-1">{course.title}</h2>
                </div>
                <span className="text-xs font-medium px-2 py-1 rounded-md bg-[#2E3D1B] text-slate-300 shrink-0">
                  {course.completed_lessons}/{course.lesson_count} done
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-2 line-clamp-2">{course.description}</p>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                  <span>Instructor: {course.instructor}</span>
                  <span className="text-slate-200 font-medium">{course.progress_percent}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#2E3D1B] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#9DBB5E] to-[#6B8A3A] rounded-full transition-all"
                    style={{ width: `${course.progress_percent}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Lesson List + Active Lesson Workspace */}
      {lessons.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sticky Column: Course Lessons + Lesson Notes */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 self-start space-y-5">
            <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-2 pb-2 border-b border-[#2E3D1B]">
                Course Lessons
              </div>
              {lessons.map((lesson) => {
              const prog = mergedProgressMap.get(lesson.id);
              const isActive = lesson.id === activeLesson?.id;
              const isCached = cachedLessonIds.has(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-3 ${
                    isActive
                      ? "bg-[#6B8A3A]/10 border-[#6B8A3A]/30 text-white"
                      : "bg-[#1B2610]/40 border-transparent hover:bg-[#2E3D1B]/50 text-slate-300"
                  }`}
                >
                  {prog?.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <PlayCircle className="w-4 h-4 text-[#9DBB5E] mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {lesson.order_index}. {lesson.title}
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] text-slate-400 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {lesson.duration_seconds
                          ? `${Math.floor(lesson.duration_seconds / 60)}m ${String(
                              lesson.duration_seconds % 60
                            ).padStart(2, "0")}s`
                          : `${lesson.duration_minutes}m`}
                      </span>
                      <span>{lesson.estimated_size_kb} KB</span>
                      <span className={isCached ? "text-emerald-400" : "text-slate-500"}>
                        {isCached ? "Offline Ready" : "Online"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
            </div>

            {/* Notes Editor */}
            {activeLesson && (
              <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#9DBB5E]" />
                    Lesson Notes
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    {activeProgress && (
                      <span
                        className={
                          activeProgress.syncStatus === "local_only"
                            ? "text-amber-300"
                            : activeProgress.syncStatus === "conflict"
                            ? "text-rose-300"
                            : "text-emerald-400"
                        }
                      >
                        {activeProgress.syncStatus === "local_only"
                          ? "Saved locally"
                          : activeProgress.syncStatus === "conflict"
                          ? "Sync conflict"
                          : "Synchronized"}
                      </span>
                    )}
                    {saveFeedback && (
                      <span className="text-[#D4E3AE]">• {saveFeedback}</span>
                    )}
                  </div>
                </div>
                <textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={5}
                  placeholder="Write your study notes here (saved offline automatically if disconnected)..."
                  className="w-full rounded-lg bg-[#0A0E06] border border-[#2E3D1B] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#6B8A3A]/60"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSaveNotes()}
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2E3D1B] hover:bg-[#3A4A22] text-slate-100 text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5 text-[#9DBB5E]" />
                    {isSaving ? "Saving..." : "Save Notes"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Active Lesson Content, Video & Quiz */}
          <div className="lg:col-span-8 space-y-5">
            {activeLesson ? (
              <>
                <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#2E3D1B]">
                    <div>
                      <div className="text-xs text-[#9DBB5E] font-medium flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        Lesson {activeLesson.order_index}
                      </div>
                      <h2 className="text-xl font-semibold text-white mt-1">
                        {activeLesson.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full border ${
                          activeLessonCached
                            ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                            : "bg-[#1B2610] border-[#3A4A22] text-slate-400"
                        }`}
                      >
                        {activeLessonCached ? "Cached Offline" : "Not Cached"}
                      </span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-[#1B2610] border border-[#3A4A22] text-slate-300">
                        {activeProgress?.completed ? "Completed" : "In Progress"}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 mt-4">{activeLesson.summary}</p>
                  <div className="mt-4 p-4 rounded-lg bg-[#0A0E06]/70 border border-[#2E3D1B]/80 text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                    {activeLesson.content_markdown}
                  </div>
                </div>

                <AdaptiveMediaPlayer
                  lessonTitle={activeLesson.title}
                  lessonId={activeLesson.id}
                  courseId={activeLesson.course_id}
                />

                {/* Multi-Question Checkpoint Assessment */}
                <LessonQuizPanel
                  lesson={activeLesson}
                  savedScore={activeProgress?.quiz_score}
                  isSaving={isSaving}
                  onSubmitQuiz={handleSubmitQuiz}
                />
              </>
            ) : (
              <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B] p-6 text-sm text-slate-400">
                Select a lesson to begin.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

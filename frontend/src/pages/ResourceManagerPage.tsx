import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  DownloadCloud,
  Film,
  HardDrive,
  Layers,
  Play,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { AdaptiveMediaPlayer } from "../components/AdaptiveMediaPlayer";
import { useNetwork } from "../context/NetworkContext";
import { apiClient } from "../services/api";
import { apiScheduler } from "../services/apiScheduler";
import { clearPrefetchCache } from "../services/prefetchManager";

function formatShortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function ResourceManagerPage() {
  const {
    adaptationPolicy,
    adaptationEvents,
    prefetchedIds,
    cachedUsageKb,
    lastPrefetchPlan,
    runPrefetchNow,
    refreshAdaptation,
  } = useNetwork();

  const resourcesQuery = useQuery({
    queryKey: ["resources"],
    queryFn: apiClient.getResources,
  });

  const coursesQuery = useQuery({
    queryKey: ["courses"],
    queryFn: apiClient.getCourses,
  });

  const lessonsQuery = useQuery({
    queryKey: ["lessons"],
    queryFn: () => apiClient.getLessons(),
  });

  const courses = coursesQuery.data ?? [];
  const lessons = lessonsQuery.data ?? [];

  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [resourceFilter, setResourceFilter] = useState<
    "all" | "lesson_bundle" | "quiz" | "media_segment"
  >("all");

  useEffect(() => {
    if (selectedLessonId === null && lessons.length > 0) {
      setSelectedLessonId(lessons[0].id);
    }
  }, [lessons, selectedLessonId]);

  const selectedLesson =
    lessons.find((lesson) => lesson.id === selectedLessonId) ?? lessons[0] ?? null;

  const filteredResources = (resourcesQuery.data ?? []).filter((res) =>
    resourceFilter === "all" ? true : res.resource_type === resourceFilter
  );

  const cachedSet = new Set(prefetchedIds);
  const schedulerStats = apiScheduler.getStats();
  const planByResourceId = new Map(
    (lastPrefetchPlan?.items ?? []).map((item) => [item.resource.id, item])
  );

  const handleClearCache = async () => {
    await clearPrefetchCache();
    await runPrefetchNow();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Resource Manager &amp; Adaptive Policy
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Prediction-driven prefetch prioritization, cache budget control, and adaptive media quality selection.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            type="button"
            onClick={() => void runPrefetchNow("DEGRADING")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            Run Smart Prefetch
          </button>
          <button
            type="button"
            onClick={() => {
              void handleClearCache();
              void refreshAdaptation();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-slate-300 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            Clear Cache
          </button>
        </div>
      </div>

      {/* Active Policy Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Active Adaptation Mode</div>
          <div className="text-xl font-semibold text-[#D4E3AE] mt-1.5">
            {adaptationPolicy?.active_mode ?? "NORMAL"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {adaptationPolicy?.cooldown_active
              ? `Cooldown active (${adaptationPolicy.cooldown_remaining_seconds}s)`
              : "Hysteresis ready"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Selected Media Quality</div>
          <div className="text-xl font-semibold text-white mt-1.5">
            {adaptationPolicy?.media_quality ?? "1080p"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Sync: {adaptationPolicy?.sync_interval_seconds ?? 10}s • Deferred APIs:{" "}
            {schedulerStats.deferredQueueLength}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Prefetched Assets</span>
            <Layers className="w-4 h-4 text-[#9DBB5E]" />
          </div>
          <div className="text-xl font-semibold text-white mt-1.5">
            {prefetchedIds.length} / {resourcesQuery.data?.length ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Prefetcher: {adaptationPolicy?.prefetch_enabled ? "Active" : "Standby"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Cache Storage Used</span>
            <HardDrive className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-semibold text-white mt-1.5">
            {cachedUsageKb} KB <span className="text-xs text-slate-400 font-normal">/ 3000 KB</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#2E3D1B] mt-2 overflow-hidden">
            <div
              className="h-full bg-emerald-400 rounded-full"
              style={{ width: `${Math.min(100, (cachedUsageKb / 3000) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Adaptive Media Player Demo */}
      <div className="space-y-3">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Film className="w-4 h-4 text-[#9DBB5E]" />
            <span>Select Lesson Lecture Video (Narrated Audio + Slides):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select lesson video"
              value={selectedLesson?.id ?? ""}
              onChange={(e) => setSelectedLessonId(Number(e.target.value))}
              className="rounded-lg bg-[#0A0E06] border border-[#3A4A22] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#6B8A3A]"
            >
              {lessons.map((lesson) => {
                const course = courses.find((c) => c.id === lesson.course_id);
                return (
                  <option key={lesson.id} value={lesson.id}>
                    {course ? `${course.title} — ` : ""}Lesson {lesson.order_index}: {lesson.title}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <AdaptiveMediaPlayer
          lessonTitle={selectedLesson?.title ?? "Adaptive Bitrate Demonstration"}
          lessonId={selectedLesson?.id}
          courseId={selectedLesson?.course_id ?? 1}
        />
      </div>

      {/* Resource Catalog Table */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Learning &amp; Media Resource Queue</h2>
            <span className="text-xs text-slate-400">
              Showing {filteredResources.length} of {resourcesQuery.data?.length ?? 0} assets (priority-ordered with storage budget)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ["all", "All"],
                ["media_segment", "Narrated Videos"],
                ["lesson_bundle", "Lessons"],
                ["quiz", "Quizzes"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setResourceFilter(key)}
                className={`px-2.5 py-1 rounded-md border transition-colors ${
                  resourceFilter === key
                    ? "bg-[#6B8A3A] border-[#6B8A3A] text-slate-950 font-semibold"
                    : "bg-[#1B2610] border-[#3A4A22] text-slate-300 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Resource</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Policy Reason</th>
                <th className="px-4 py-3 text-right">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {filteredResources.map((res) => {
                const isCached = cachedSet.has(res.id);
                const planItem = planByResourceId.get(res.id);
                const isSelectedVideo =
                  res.resource_type === "media_segment" && res.lesson_id === selectedLesson?.id;
                return (
                  <tr
                    key={res.id}
                    className={`hover:bg-[#1B2610]/40 ${
                      isSelectedVideo ? "bg-[#1B2610]/60" : ""
                    }`}
                  >
                    <td className="px-4 py-2.5 font-medium text-white">{res.title}</td>
                    <td className="px-4 py-2.5 text-slate-400">{res.resource_type}</td>
                    <td className="px-4 py-2.5 uppercase font-medium">
                      <span
                        className={
                          res.priority === "critical"
                            ? "text-rose-300"
                            : res.priority === "high"
                            ? "text-amber-300"
                            : "text-slate-400"
                        }
                      >
                        {res.priority}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{res.size_kb} KB</td>
                    <td className="px-4 py-2.5">
                      {isCached ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                          <CheckCircle2 className="w-3 h-3" />
                          Cached
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2E3D1B] text-slate-400">
                          <Clock className="w-3 h-3" />
                          On-demand
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-400">
                      {planItem?.reason ?? (isCached ? "Available in local Cache Storage" : "Awaiting policy trigger")}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {res.resource_type === "media_segment" && res.lesson_id ? (
                        <button
                          type="button"
                          onClick={() => setSelectedLessonId(res.lesson_id ?? null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-[#D4E3AE] font-medium transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          {isSelectedVideo ? "Selected" : "Load"}
                        </button>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adaptation Event Log */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#9DBB5E]" />
            Adaptation Decision Event Log
          </h2>
          <span className="text-xs text-slate-400">{adaptationEvents.length} transitions</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Transition</th>
                <th className="px-4 py-3">Media</th>
                <th className="px-4 py-3">Prefetch</th>
                <th className="px-4 py-3">Trigger Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {adaptationEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No mode transitions recorded yet (operating in baseline NORMAL).
                  </td>
                </tr>
              ) : (
                adaptationEvents.slice(0, 10).map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#1B2610]/40">
                    <td className="px-4 py-2.5 font-mono text-slate-400">
                      {formatShortTime(ev.created_at)}
                    </td>
                    <td className="px-4 py-2.5 font-medium">
                      {ev.previous_mode} → <span className="text-[#D4E3AE]">{ev.new_mode}</span>
                    </td>
                    <td className="px-4 py-2.5">{ev.media_quality}</td>
                    <td className="px-4 py-2.5">{ev.prefetch_enabled ? "Enabled" : "Off"}</td>
                    <td className="px-4 py-2.5 text-slate-400">{ev.trigger_reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

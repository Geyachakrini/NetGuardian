import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  DownloadCloud,
  FileText,
  HardDriveDownload,
  RefreshCw,
} from "lucide-react";
import { apiClient } from "../services/api";
import { cacheCoursesAndLessons, getLastSyncTime } from "../services/syncEngine";
import {
  offlineDb,
  type CachedCourse,
  type CachedLesson,
  type LocalProgressRecord,
} from "../storage/db";

export function OfflineCenterPage() {
  const [courses, setCourses] = useState<CachedCourse[]>([]);
  const [lessons, setLessons] = useState<CachedLesson[]>([]);
  const [localProgress, setLocalProgress] = useState<LocalProgressRecord[]>([]);
  const [storageUsageMb, setStorageUsageMb] = useState<string>("—");
  const [cachingNow, setCachingNow] = useState(false);

  const loadLocalSnapshot = async () => {
    const [c, l, p] = await Promise.all([
      offlineDb.courses.toArray(),
      offlineDb.lessons.toArray(),
      offlineDb.progress.toArray(),
    ]);
    setCourses(c);
    setLessons(l);
    setLocalProgress(p);

    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const usedMb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2);
        setStorageUsageMb(`${usedMb} MB`);
      } catch {
        setStorageUsageMb("Unavailable");
      }
    }
  };

  useEffect(() => {
    void loadLocalSnapshot();
  }, []);

  const handleCacheAll = async () => {
    setCachingNow(true);
    try {
      const [remoteCourses, remoteLessons] = await Promise.all([
        apiClient.getCourses(),
        apiClient.getLessons(),
      ]);
      await cacheCoursesAndLessons(remoteCourses, remoteLessons);
      await loadLocalSnapshot();
    } finally {
      setCachingNow(false);
    }
  };

  const lastSync = getLastSyncTime();
  const localOnlyCount = localProgress.filter((p) => p.syncStatus === "local_only").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Offline Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect IndexedDB (Dexie.js) cached courses, lessons, local notes, and quiz responses.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            type="button"
            onClick={() => void loadLocalSnapshot()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#9DBB5E]" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleCacheAll()}
            disabled={cachingNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <DownloadCloud className="w-3.5 h-3.5" />
            {cachingNow ? "Caching..." : "Cache All Lessons Now"}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Cached Courses / Lessons</span>
            <HardDriveDownload className="w-4 h-4 text-[#9DBB5E]" />
          </div>
          <div className="text-xl font-semibold text-white mt-1.5">
            {courses.length} / {lessons.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Stored in IndexedDB</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Local Progress &amp; Notes</span>
            <FileText className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-semibold text-white mt-1.5">{localProgress.length}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {localOnlyCount} awaiting server sync
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Browser Storage Used</span>
            <Database className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-semibold text-white mt-1.5">{storageUsageMb}</div>
          <div className="text-[11px] text-slate-500 mt-1">StorageManager estimate</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Last Sync Time</div>
          <div className="text-sm font-medium text-white mt-2">
            {lastSync ? new Date(lastSync).toLocaleTimeString() : "Not synced yet"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Persists across restarts</div>
        </div>
      </div>

      {/* Cached Lessons Table */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Locally Cached Lessons</h2>
          <span className="text-xs text-slate-400">{lessons.length} available offline</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Lesson</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Offline Status</th>
                <th className="px-4 py-3">Cached At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {lessons.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No lessons cached in IndexedDB yet. Open Learning Dashboard or click &quot;Cache All Lessons Now&quot;.
                  </td>
                </tr>
              ) : (
                lessons.map((l) => (
                  <tr key={l.id} className="hover:bg-[#1B2610]/40">
                    <td className="px-4 py-2.5 font-medium text-white">
                      {l.order_index}. {l.title}
                    </td>
                    <td className="px-4 py-2.5 uppercase">{l.priority}</td>
                    <td className="px-4 py-2.5">{l.estimated_size_kb} KB</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                        <CheckCircle2 className="w-3 h-3" />
                        Available Offline
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">
                      {new Date(l.cachedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Locally Saved Notes & Quiz Answers */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B]">
          <h2 className="text-sm font-semibold text-white">Local Notes &amp; Quiz State</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Lesson ID</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Quiz Score</th>
                <th className="px-4 py-3">Sync Status</th>
                <th className="px-4 py-3">Notes Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {localProgress.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No local progress saved yet.
                  </td>
                </tr>
              ) : (
                localProgress.map((p) => (
                  <tr key={p.lesson_id} className="hover:bg-[#1B2610]/40">
                    <td className="px-4 py-2.5 font-mono">#{p.lesson_id}</td>
                    <td className="px-4 py-2.5">{p.progress_percent}%</td>
                    <td className="px-4 py-2.5">
                      {p.quiz_score !== null ? `${p.quiz_score}%` : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          p.syncStatus === "synced"
                            ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
                            : p.syncStatus === "conflict"
                            ? "bg-rose-500/10 text-rose-300 border border-rose-500/25"
                            : "bg-amber-500/10 text-amber-300 border border-amber-500/25"
                        }`}
                      >
                        {p.syncStatus === "synced"
                          ? "Synchronized"
                          : p.syncStatus === "conflict"
                          ? "Conflict"
                          : "Saved Locally"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 max-w-xs truncate">
                      {p.notes || "—"}
                    </td>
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

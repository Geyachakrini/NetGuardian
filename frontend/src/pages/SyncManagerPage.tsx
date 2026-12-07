import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useNetwork } from "../context/NetworkContext";
import { getLastSyncTime } from "../services/syncEngine";
import { offlineDb, type SyncQueueItem } from "../storage/db";

export function SyncManagerPage() {
  const { isOnline, triggerRecoverySync, refreshSyncCount } = useNetwork();
  const [queueItems, setQueueItems] = useState<SyncQueueItem[]>([]);
  const [syncing, setSyncing] = useState(false);

  const loadQueue = async () => {
    const items = await offlineDb.syncQueue.orderBy("id").reverse().toArray();
    setQueueItems(items);
  };

  useEffect(() => {
    void loadQueue();
    const timer = window.setInterval(() => {
      void loadQueue();
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await triggerRecoverySync();
      await loadQueue();
    } finally {
      setSyncing(false);
    }
  };

  const handleClearCompleted = async () => {
    await offlineDb.syncQueue.where("status").equals("completed").delete();
    await refreshSyncCount();
    await loadQueue();
  };

  const pendingCount = queueItems.filter((i) => i.status === "pending").length;
  const completedCount = queueItems.filter((i) => i.status === "completed").length;
  const failedCount = queueItems.filter(
    (i) => i.status === "failed" || i.status === "conflict"
  ).length;
  const totalCount = queueItems.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;
  const lastSync = getLastSyncTime();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Sync Manager &amp; Recovery Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Persistent idempotent operation queue with priority ordering, retry tracking, and conflict protection.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            type="button"
            onClick={() => void handleClearCompleted()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-slate-300 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            Clear Completed
          </button>
          <button
            type="button"
            onClick={() => void handleSyncNow()}
            disabled={!isOnline || syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Synchronizing..." : "Sync Now"}
          </button>
        </div>
      </div>

      {/* Sync Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Pending Operations</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-semibold text-white mt-1.5">{pendingCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Survives browser refresh</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-semibold text-white mt-1.5">{completedCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Idempotency verified</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Failed / Conflicts</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-semibold text-white mt-1.5">{failedCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Safe retry &amp; version check</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Sync Progress</div>
          <div className="text-2xl font-semibold text-[#D4E3AE] mt-1.5">{progressPct}%</div>
          <div className="h-1.5 w-full rounded-full bg-[#2E3D1B] mt-2 overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Last sync: {lastSync ? new Date(lastSync).toLocaleTimeString() : "—"}
          </div>
        </div>
      </div>

      {/* Queue Operations Table */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Persistent Sync Queue</h2>
          <span className="text-xs text-slate-400">{totalCount} total operations</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Operation</th>
                <th className="px-4 py-3">Lesson</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Retries</th>
                <th className="px-4 py-3">Idempotency Key</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {queueItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Sync queue is empty. Offline note or quiz edits will appear here automatically.
                  </td>
                </tr>
              ) : (
                queueItems.map((item) => (
                  <tr key={item.operationId} className="hover:bg-[#1B2610]/40">
                    <td className="px-4 py-2.5 font-medium text-white">{item.operationType}</td>
                    <td className="px-4 py-2.5">#{item.payload.lesson_id}</td>
                    <td className="px-4 py-2.5 uppercase">{item.priority}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          item.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
                            : item.status === "pending" || item.status === "syncing"
                            ? "bg-amber-500/10 text-amber-300 border border-amber-500/25"
                            : "bg-rose-500/10 text-rose-300 border border-rose-500/25"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{item.retryCount}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">
                      {item.idempotencyKey.slice(0, 16)}…
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 max-w-xs truncate">
                      {item.lastError ?? "Queued for recovery"}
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

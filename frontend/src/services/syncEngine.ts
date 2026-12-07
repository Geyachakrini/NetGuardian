import { apiClient } from "./api";
import {
  offlineDb,
  type LocalProgressRecord,
  type QueuePriority,
  type SyncQueueItem,
} from "../storage/db";
import type { CourseSummary, LessonItem, ProgressItem, ProgressUpdatePayload } from "../types";

const LAST_SYNC_KEY = "netguardian_last_sync_at";

const PRIORITY_WEIGHT: Record<QueuePriority, number> = {
  critical: 0,
  normal: 1,
  low: 2,
};

function generateKey(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getLastSyncTime(): string | null {
  try {
    return localStorage.getItem(LAST_SYNC_KEY);
  } catch {
    return null;
  }
}

function setLastSyncTime(iso: string): void {
  try {
    localStorage.setItem(LAST_SYNC_KEY, iso);
  } catch {
    // Ignore storage errors
  }
}

export async function cacheCoursesAndLessons(
  courses: CourseSummary[],
  lessons: LessonItem[]
): Promise<void> {
  const now = new Date().toISOString();
  await offlineDb.courses.bulkPut(courses.map((c) => ({ ...c, cachedAt: now })));
  await offlineDb.lessons.bulkPut(lessons.map((l) => ({ ...l, cachedAt: now })));
}

export async function cacheServerProgress(items: ProgressItem[]): Promise<void> {
  const existing = await offlineDb.progress.toArray();
  const existingMap = new Map(existing.map((e) => [e.lesson_id, e]));
  const toPut: LocalProgressRecord[] = [];

  for (const item of items) {
    const local = existingMap.get(item.lesson_id);
    // Do not overwrite un-synced local edits with older server state
    if (local && local.syncStatus === "local_only") {
      continue;
    }
    toPut.push({
      ...item,
      syncStatus: "synced",
    });
  }
  if (toPut.length > 0) {
    await offlineDb.progress.bulkPut(toPut);
  }
}

export async function saveProgressOfflineFirst(
  payload: ProgressUpdatePayload & { course_id: number },
  forceQueue = false
): Promise<{ record: LocalProgressRecord; queued: boolean }> {
  const now = new Date().toISOString();
  const existing = await offlineDb.progress.get(payload.lesson_id);

  const nextRecord: LocalProgressRecord = {
    lesson_id: payload.lesson_id,
    course_id: payload.course_id,
    completed: payload.completed ?? existing?.completed ?? false,
    progress_percent: payload.progress_percent ?? existing?.progress_percent ?? 0,
    notes: payload.notes ?? existing?.notes ?? "",
    selected_quiz_answer:
      payload.selected_quiz_answer !== undefined
        ? payload.selected_quiz_answer
        : existing?.selected_quiz_answer ?? null,
    quiz_score: existing?.quiz_score ?? null,
    version: existing?.version ?? payload.client_version ?? 1,
    syncStatus: "local_only",
    last_accessed_at: now,
    updated_at: now,
  };

  if (!forceQueue && (typeof navigator === "undefined" || navigator.onLine)) {
    try {
      const serverSaved = await apiClient.updateProgress({
        lesson_id: payload.lesson_id,
        completed: payload.completed,
        progress_percent: payload.progress_percent,
        notes: payload.notes,
        selected_quiz_answer: payload.selected_quiz_answer,
        quiz_answers: payload.quiz_answers,
        client_version: payload.client_version,
      });
      const syncedRecord: LocalProgressRecord = {
        ...serverSaved,
        syncStatus: "synced",
      };
      await offlineDb.progress.put(syncedRecord);
      setLastSyncTime(now);
      return { record: syncedRecord, queued: false };
    } catch {
      // Fall through to persistent local save + queue
    }
  }

  await offlineDb.progress.put(nextRecord);

  const opType =
    payload.quiz_answers !== undefined || payload.selected_quiz_answer !== undefined
      ? "quiz_submit"
      : "note_save";
  const queueItem: SyncQueueItem = {
    operationId: generateKey("op"),
    idempotencyKey: generateKey("idem"),
    operationType: opType,
    priority: "critical",
    status: "pending",
    retryCount: 0,
    clientVersion: existing?.version ?? payload.client_version,
    payload: {
      lesson_id: payload.lesson_id,
      completed: payload.completed,
      progress_percent: payload.progress_percent,
      notes: payload.notes,
      selected_quiz_answer: payload.selected_quiz_answer,
      quiz_answers: payload.quiz_answers,
    },
    createdAt: now,
    updatedAt: now,
  };
  await offlineDb.syncQueue.add(queueItem);
  return { record: nextRecord, queued: true };
}

export async function runRecoverySync(): Promise<{
  attempted: number;
  completed: number;
  conflicts: number;
  failed: number;
}> {
  const eligible = await offlineDb.syncQueue
    .where("status")
    .anyOf(["pending", "failed"])
    .toArray();

  if (eligible.length === 0) {
    return { attempted: 0, completed: 0, conflicts: 0, failed: 0 };
  }

  eligible.sort((a, b) => {
    const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    if (pDiff !== 0) return pDiff;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const now = new Date().toISOString();
  await Promise.all(
    eligible.map((item) =>
      item.id !== undefined
        ? offlineDb.syncQueue.update(item.id, { status: "syncing", updatedAt: now })
        : Promise.resolve()
    )
  );

  try {
    const batchRes = await apiClient.syncBatch({
      operations: eligible.map((item) => ({
        idempotency_key: item.idempotencyKey,
        operation_type: item.operationType,
        payload: item.payload,
        client_version: item.clientVersion,
      })),
    });

    const resultByKey = new Map(
      batchRes.results.map((r) => [r.idempotency_key, r])
    );

    let completed = 0;
    let conflicts = 0;
    let failed = 0;

    for (const item of eligible) {
      const res = resultByKey.get(item.idempotencyKey);
      if (!res || item.id === undefined) continue;

      if (res.status === "completed" || res.status === "already_processed") {
        completed += 1;
        await offlineDb.syncQueue.update(item.id, {
          status: "completed",
          updatedAt: new Date().toISOString(),
          lastError: undefined,
        });
        const localProg = await offlineDb.progress.get(item.payload.lesson_id);
        if (localProg) {
          await offlineDb.progress.update(item.payload.lesson_id, {
            syncStatus: "synced",
            version: res.server_version ?? localProg.version,
          });
        }
      } else if (res.status === "conflict") {
        conflicts += 1;
        await offlineDb.syncQueue.update(item.id, {
          status: "conflict",
          lastError: res.detail,
          updatedAt: new Date().toISOString(),
        });
        await offlineDb.progress.update(item.payload.lesson_id, {
          syncStatus: "conflict",
        });
      } else {
        failed += 1;
        await offlineDb.syncQueue.update(item.id, {
          status: "failed",
          retryCount: item.retryCount + 1,
          lastError: res.detail,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    if (completed > 0) {
      setLastSyncTime(new Date().toISOString());
    }

    return {
      attempted: eligible.length,
      completed,
      conflicts,
      failed,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error during sync";
    await Promise.all(
      eligible.map((item) =>
        item.id !== undefined
          ? offlineDb.syncQueue.update(item.id, {
              status: "failed",
              retryCount: item.retryCount + 1,
              lastError: msg,
              updatedAt: new Date().toISOString(),
            })
          : Promise.resolve()
      )
    );
    return {
      attempted: eligible.length,
      completed: 0,
      conflicts: 0,
      failed: eligible.length,
    };
  }
}

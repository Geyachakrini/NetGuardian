import Dexie, { type Table } from "dexie";
import type { CourseSummary, LessonItem } from "../types";

export interface CachedCourse extends CourseSummary {
  cachedAt: string;
}

export interface CachedLesson extends LessonItem {
  cachedAt: string;
}

export type LocalSyncStatus = "synced" | "local_only" | "conflict";

export interface LocalProgressRecord {
  lesson_id: number;
  course_id: number;
  completed: boolean;
  progress_percent: number;
  notes: string;
  selected_quiz_answer: number | null;
  quiz_score: number | null;
  version: number;
  syncStatus: LocalSyncStatus;
  last_accessed_at: string;
  updated_at: string;
}

export type QueueOperationStatus = "pending" | "syncing" | "completed" | "failed" | "conflict";
export type QueuePriority = "critical" | "normal" | "low";

export interface SyncQueueItem {
  id?: number;
  operationId: string;
  idempotencyKey: string;
  operationType: "progress_update" | "quiz_submit" | "note_save";
  priority: QueuePriority;
  status: QueueOperationStatus;
  retryCount: number;
  clientVersion?: number;
  payload: {
    lesson_id: number;
    completed?: boolean;
    progress_percent?: number;
    notes?: string;
    selected_quiz_answer?: number;
    quiz_answers?: number[];
  };
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

class NetGuardianDatabase extends Dexie {
  courses!: Table<CachedCourse, number>;
  lessons!: Table<CachedLesson, number>;
  progress!: Table<LocalProgressRecord, number>;
  syncQueue!: Table<SyncQueueItem, number>;

  constructor() {
    super("netguardian_offline_db");
    this.version(1).stores({
      courses: "id, slug, cachedAt",
      lessons: "id, course_id, order_index, cachedAt",
      progress: "lesson_id, course_id, syncStatus, updated_at",
      syncQueue: "++id, operationId, idempotencyKey, status, priority, createdAt",
    });
  }
}

export const offlineDb = new NetGuardianDatabase();

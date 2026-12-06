export type RequestPriority = "critical" | "normal" | "low";

interface DeferredTask<T = unknown> {
  id: string;
  priority: RequestPriority;
  execute: () => Promise<T>;
  resolve: (value: T | null) => void;
  reject: (reason?: unknown) => void;
}

export interface SchedulerStats {
  deferNonCritical: boolean;
  deferredQueueLength: number;
  flushedCount: number;
  executedCount: number;
}

class ApiRequestScheduler {
  private deferNonCritical = false;
  private deferredQueue: DeferredTask[] = [];
  private flushedCount = 0;
  private executedCount = 0;
  private readonly maxDeferred = 50;

  setDeferNonCritical(defer: boolean): void {
    const wasDeferring = this.deferNonCritical;
    this.deferNonCritical = defer;
    if (wasDeferring && !defer) {
      void this.flushDeferred();
    }
  }

  getStats(): SchedulerStats {
    return {
      deferNonCritical: this.deferNonCritical,
      deferredQueueLength: this.deferredQueue.length,
      flushedCount: this.flushedCount,
      executedCount: this.executedCount,
    };
  }

  async schedule<T>(
    priority: RequestPriority,
    execute: () => Promise<T>
  ): Promise<T | null> {
    if (priority === "low" && this.deferNonCritical) {
      return new Promise<T | null>((resolve, reject) => {
        if (this.deferredQueue.length >= this.maxDeferred) {
          this.deferredQueue.shift();
        }
        this.deferredQueue.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          priority,
          execute: execute as () => Promise<unknown>,
          resolve: resolve as (v: unknown) => void,
          reject,
        });
      });
    }

    this.executedCount += 1;
    return execute();
  }

  async flushDeferred(): Promise<number> {
    if (this.deferNonCritical || this.deferredQueue.length === 0) {
      return 0;
    }
    const pending = [...this.deferredQueue];
    this.deferredQueue = [];
    let flushed = 0;

    for (const task of pending) {
      try {
        const result = await task.execute();
        this.flushedCount += 1;
        this.executedCount += 1;
        flushed += 1;
        task.resolve(result);
      } catch (err) {
        task.reject(err);
      }
    }
    return flushed;
  }

  resetForTests(): void {
    this.deferNonCritical = false;
    this.deferredQueue = [];
    this.flushedCount = 0;
    this.executedCount = 0;
  }
}

export const apiScheduler = new ApiRequestScheduler();

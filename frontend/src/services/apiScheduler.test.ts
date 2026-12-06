import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiScheduler } from "./apiScheduler";

describe("ApiRequestScheduler", () => {
  beforeEach(() => {
    apiScheduler.resetForTests();
  });

  it("executes critical requests immediately even when deferNonCritical is true", async () => {
    apiScheduler.setDeferNonCritical(true);
    const criticalFn = vi.fn().mockResolvedValue("ok");
    const result = await apiScheduler.schedule("critical", criticalFn);
    expect(result).toBe("ok");
    expect(criticalFn).toHaveBeenCalledTimes(1);
  });

  it("defers low-priority requests in CRITICAL mode and flushes them on recovery", async () => {
    apiScheduler.setDeferNonCritical(true);
    const lowFn = vi.fn().mockResolvedValue("flushed");

    const deferredPromise = apiScheduler.schedule("low", lowFn);
    expect(lowFn).not.toHaveBeenCalled();
    expect(apiScheduler.getStats().deferredQueueLength).toBe(1);

    // Recover to NORMAL mode -> automatic flush
    apiScheduler.setDeferNonCritical(false);
    const value = await deferredPromise;
    expect(value).toBe("flushed");
    expect(lowFn).toHaveBeenCalledTimes(1);
    expect(apiScheduler.getStats().flushedCount).toBe(1);
  });
});

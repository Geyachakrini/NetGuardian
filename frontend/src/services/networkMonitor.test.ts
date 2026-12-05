import { describe, expect, it } from "vitest";
import { deriveClientNetworkState } from "../services/networkMonitor";
import type { TelemetrySample } from "../types";

const baseSample: TelemetrySample = {
  source: "live_browser",
  is_simulated: false,
  latency_ms: 45,
  jitter_ms: 5,
  throughput_mbps: 15,
  success_rate: 100,
  failure_rate: 0,
  packet_loss_pct: 0,
  is_online: true,
  effective_connection_type: "4g",
  sample_window_size: 5,
  recorded_at: "2026-12-05T16:00:00Z",
};

describe("deriveClientNetworkState", () => {
  it("classifies NORMAL, DEGRADING, CRITICAL, and OFFLINE accurately", () => {
    expect(deriveClientNetworkState(baseSample)).toBe("NORMAL");
    expect(deriveClientNetworkState({ ...baseSample, latency_ms: 260 })).toBe("DEGRADING");
    expect(deriveClientNetworkState({ ...baseSample, latency_ms: 620 })).toBe("CRITICAL");
    expect(deriveClientNetworkState({ ...baseSample, is_online: false })).toBe("OFFLINE");
  });
});

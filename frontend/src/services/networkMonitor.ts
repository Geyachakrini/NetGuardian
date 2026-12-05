import { apiClient } from "./api";
import type { NetworkMode, TelemetryCreatePayload, TelemetrySample } from "../types";

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
}

interface ProbeOutcome {
  ok: boolean;
  latencyMs: number;
  throughputMbps: number;
  timestamp: string;
}

export function getBrowserConnectionInfo(): {
  effectiveType: string | null;
  downlinkHint: number | null;
} {
  if (typeof navigator === "undefined") {
    return { effectiveType: null, downlinkHint: null };
  }
  const nav = navigator as NavigatorWithConnection;
  const conn = nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
  return {
    effectiveType: conn?.effectiveType ?? null,
    downlinkHint: typeof conn?.downlink === "number" ? conn.downlink : null,
  };
}

export function deriveClientNetworkState(sample: TelemetrySample | null): NetworkMode {
  if (!sample) return "NORMAL";
  if (!sample.is_online) return "OFFLINE";
  if (sample.latency_ms >= 500 || sample.failure_rate >= 20 || sample.throughput_mbps < 1.0) {
    return "CRITICAL";
  }
  if (
    sample.latency_ms >= 200 ||
    sample.jitter_ms >= 50 ||
    sample.failure_rate >= 5 ||
    sample.throughput_mbps < 3.0
  ) {
    return "DEGRADING";
  }
  return "NORMAL";
}

export class BrowserNetworkMonitor {
  private readonly maxWindow: number;
  private probes: ProbeOutcome[] = [];

  constructor(maxWindow = 15) {
    this.maxWindow = maxWindow;
  }

  private computeJitterMs(): number {
    const okLatencies = this.probes.filter((p) => p.ok).map((p) => p.latencyMs);
    if (okLatencies.length < 2) return 0;
    let totalDiff = 0;
    for (let i = 1; i < okLatencies.length; i += 1) {
      totalDiff += Math.abs(okLatencies[i] - okLatencies[i - 1]);
    }
    return Number((totalDiff / (okLatencies.length - 1)).toFixed(2));
  }

  private inspectResourceTimingBytes(): { bytes: number; durationMs: number } | null {
    if (typeof performance === "undefined" || typeof performance.getEntriesByType !== "function") {
      return null;
    }
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      const entry = entries[i];
      if (entry.name.includes("/api/network/ping")) {
        const bytes = entry.transferSize > 0 ? entry.transferSize : entry.encodedBodySize;
        if (bytes > 0 && entry.duration > 0) {
          return { bytes, durationMs: entry.duration };
        }
      }
    }
    return null;
  }

  async collectSample(): Promise<TelemetrySample> {
    const browserOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
    const { effectiveType, downlinkHint } = getBrowserConnectionInfo();
    const nowIso = new Date().toISOString();

    if (!browserOnline) {
      this.probes.push({
        ok: false,
        latencyMs: 0,
        throughputMbps: 0,
        timestamp: nowIso,
      });
      if (this.probes.length > this.maxWindow) {
        this.probes.shift();
      }
      const total = this.probes.length;
      const successes = this.probes.filter((p) => p.ok).length;
      const successRate = Number(((successes / total) * 100).toFixed(2));

      return {
        source: "live_browser",
        is_simulated: false,
        latency_ms: 0,
        jitter_ms: this.computeJitterMs(),
        throughput_mbps: 0,
        success_rate: successRate,
        failure_rate: Number((100 - successRate).toFixed(2)),
        packet_loss_pct: 100,
        is_online: false,
        effective_connection_type: effectiveType,
        sample_window_size: total,
        recorded_at: nowIso,
      };
    }

    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    let ok = false;
    let latencyMs = 0;
    let throughputMbps = 0;

    try {
      const pingData = await apiClient.pingNetwork();
      const end = typeof performance !== "undefined" ? performance.now() : Date.now();
      latencyMs = Math.max(1, Number((end - start).toFixed(2)));
      ok = pingData.ok;

      const timing = this.inspectResourceTimingBytes();
      const measuredBytes = timing?.bytes ?? new Blob([JSON.stringify(pingData)]).size;
      const durationSec = Math.max((timing?.durationMs ?? latencyMs) / 1000, 0.001);
      const rawMbps = (measuredBytes * 8) / (durationSec * 1_000_000);
      throughputMbps = Number(
        Math.min(1000, Math.max(0.05, rawMbps > 0 ? rawMbps : downlinkHint ?? 1.0)).toFixed(3)
      );
    } catch {
      const end = typeof performance !== "undefined" ? performance.now() : Date.now();
      latencyMs = Math.max(1, Number((end - start).toFixed(2)));
      ok = false;
      throughputMbps = 0;
    }

    this.probes.push({ ok, latencyMs, throughputMbps, timestamp: nowIso });
    if (this.probes.length > this.maxWindow) {
      this.probes.shift();
    }

    const total = this.probes.length;
    const successes = this.probes.filter((p) => p.ok).length;
    const successRate = Number(((successes / total) * 100).toFixed(2));
    const failureRate = Number((100 - successRate).toFixed(2));

    const payload: TelemetryCreatePayload = {
      source: "live_browser",
      is_simulated: false,
      latency_ms: latencyMs,
      jitter_ms: this.computeJitterMs(),
      throughput_mbps: throughputMbps,
      success_rate: successRate,
      failure_rate: failureRate,
      packet_loss_pct: ok ? 0 : 100,
      is_online: ok,
      effective_connection_type: effectiveType,
      sample_window_size: total,
    };

    try {
      return await apiClient.postTelemetry(payload);
    } catch {
      return {
        ...payload,
        recorded_at: nowIso,
      };
    }
  }
}

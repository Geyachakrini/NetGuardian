import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiClient } from "../services/api";
import { apiScheduler } from "../services/apiScheduler";
import { BrowserNetworkMonitor, deriveClientNetworkState } from "../services/networkMonitor";
import {
  executeSmartPrefetch,
  getCachedResourceIds,
  getCachedUsageKb,
} from "../services/prefetchManager";
import { readNetGuardianSettings } from "../services/settingsStore";
import { runRecoverySync } from "../services/syncEngine";
import { offlineDb } from "../storage/db";
import type {
  AdaptationEventItem,
  AdaptationPolicyState,
  NetworkMode,
  PredictionResult,
  PrefetchPlanResponse,
  SimulationConfig,
  SimulationPresetId,
  TelemetryCreatePayload,
  TelemetrySample,
} from "../types";

export const SIMULATION_PRESETS: Record<
  SimulationPresetId,
  { label: string; description: string; config: SimulationConfig }
> = {
  stable_wifi: {
    label: "Stable Wi-Fi",
    description: "Healthy low-latency broadband connection",
    config: {
      preset: "stable_wifi",
      latencyMs: 42,
      downloadMbps: 18,
      uploadMbps: 8,
      packetLossPct: 0,
      interruptionSeconds: 0,
    },
  },
  slow_network: {
    label: "Slow Network",
    description: "Constrained 3G/edge bandwidth with moderate latency",
    config: {
      preset: "slow_network",
      latencyMs: 260,
      downloadMbps: 1.4,
      uploadMbps: 0.5,
      packetLossPct: 2,
      interruptionSeconds: 0,
    },
  },
  high_latency: {
    label: "High Latency",
    description: "Severe RTT spikes and jitter before congestion drop",
    config: {
      preset: "high_latency",
      latencyMs: 560,
      downloadMbps: 3.2,
      uploadMbps: 1.2,
      packetLossPct: 4,
      interruptionSeconds: 0,
    },
  },
  packet_loss: {
    label: "Packet Loss",
    description: "Elevated request failures and retransmissions",
    config: {
      preset: "packet_loss",
      latencyMs: 310,
      downloadMbps: 4.5,
      uploadMbps: 1.8,
      packetLossPct: 24,
      interruptionSeconds: 0,
    },
  },
  intermittent: {
    label: "Intermittent Connection",
    description: "Alternating degradation and brief dropouts",
    config: {
      preset: "intermittent",
      latencyMs: 340,
      downloadMbps: 2.2,
      uploadMbps: 0.9,
      packetLossPct: 14,
      interruptionSeconds: 6,
    },
  },
  disconnected: {
    label: "Complete Disconnection",
    description: "Total loss of network connectivity (offline execution)",
    config: {
      preset: "disconnected",
      latencyMs: 0,
      downloadMbps: 0,
      uploadMbps: 0,
      packetLossPct: 100,
      interruptionSeconds: 15,
    },
  },
  recovery: {
    label: "Network Recovery",
    description: "Gradual stabilization back to healthy Wi-Fi",
    config: {
      preset: "recovery",
      latencyMs: 60,
      downloadMbps: 14,
      uploadMbps: 6,
      packetLossPct: 0,
      interruptionSeconds: 0,
    },
  },
};

interface NetworkContextValue {
  latestSample: TelemetrySample | null;
  rollingSamples: TelemetrySample[];
  latestPrediction: PredictionResult | null;
  predictionHistory: PredictionResult[];
  adaptationPolicy: AdaptationPolicyState | null;
  adaptationEvents: AdaptationEventItem[];
  prefetchedIds: string[];
  cachedUsageKb: number;
  lastPrefetchPlan: PrefetchPlanResponse | null;
  pendingSyncCount: number;
  networkState: NetworkMode;
  isOnline: boolean;
  isMonitoring: boolean;
  setIsMonitoring: (enabled: boolean) => void;
  probeNow: () => Promise<void>;
  runPrefetchNow: (modeOverride?: NetworkMode) => Promise<void>;
  refreshAdaptation: () => Promise<void>;
  refreshSyncCount: () => Promise<void>;
  triggerRecoverySync: () => Promise<void>;
  // Simulation controls
  simulationActive: boolean;
  simulationPaused: boolean;
  simulationConfig: SimulationConfig;
  setSimulationConfig: (config: SimulationConfig) => void;
  applySimulationPreset: (preset: SimulationPresetId) => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  stopSimulation: () => void;
  restoreNormalConnectivity: () => void;
}

const NetworkContext = createContext<NetworkContextValue | undefined>(undefined);

export function NetworkProvider({ children }: { children: ReactNode }) {
  const monitorRef = useRef(new BrowserNetworkMonitor(15));
  const simTickRef = useRef(0);
  const [rollingSamples, setRollingSamples] = useState<TelemetrySample[]>([]);
  const [predictionHistory, setPredictionHistory] = useState<PredictionResult[]>([]);
  const [adaptationPolicy, setAdaptationPolicy] = useState<AdaptationPolicyState | null>(null);
  const [adaptationEvents, setAdaptationEvents] = useState<AdaptationEventItem[]>([]);
  const [prefetchedIds, setPrefetchedIds] = useState<string[]>(() => getCachedResourceIds());
  const [cachedUsageKb, setCachedUsageKb] = useState<number>(() => getCachedUsageKb());
  const [lastPrefetchPlan, setLastPrefetchPlan] = useState<PrefetchPlanResponse | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const wasOfflineRef = useRef<boolean>(false);

  const [simulationActive, setSimulationActive] = useState(false);
  const [simulationPaused, setSimulationPaused] = useState(false);
  const [simulationConfig, setSimulationConfig] = useState<SimulationConfig>(
    SIMULATION_PRESETS.stable_wifi.config
  );

  const refreshSyncCount = useCallback(async () => {
    try {
      const count = await offlineDb.syncQueue
        .where("status")
        .anyOf(["pending", "failed", "syncing"])
        .count();
      setPendingSyncCount(count);
    } catch {
      // Ignore in restricted environments
    }
  }, []);

  const triggerRecoverySync = useCallback(async () => {
    await runRecoverySync();
    await refreshSyncCount();
  }, [refreshSyncCount]);

  useEffect(() => {
    void refreshSyncCount();
  }, [refreshSyncCount]);

  useEffect(() => {
    const onOnline = () => {
      setBrowserOnline(true);
      void triggerRecoverySync();
    };
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [triggerRecoverySync]);

  const refreshAdaptation = useCallback(async () => {
    try {
      const status = await apiClient.getAdaptationStatus();
      setAdaptationPolicy(status.policy);
      setAdaptationEvents(status.recent_events);
    } catch {
      // Ignore when offline
    }
  }, []);

  const runPrefetchNow = useCallback(
    async (modeOverride?: NetworkMode) => {
      const targetMode = modeOverride ?? adaptationPolicy?.active_mode ?? "DEGRADING";
      const { budgetKb } = readNetGuardianSettings();
      try {
        const { plan } = await executeSmartPrefetch(targetMode, budgetKb);
        setLastPrefetchPlan(plan);
        setPrefetchedIds(getCachedResourceIds());
        setCachedUsageKb(getCachedUsageKb());
      } catch {
        // Ignore when offline
      }
    },
    [adaptationPolicy?.active_mode]
  );

  useEffect(() => {
    let active = true;
    apiClient
      .getNetworkHistory(30, false)
      .then((history) => {
        if (active && history.length > 0) setRollingSamples(history);
      })
      .catch(() => {});

    apiClient
      .getPredictions(20, false)
      .then((preds) => {
        if (active && preds.length > 0) setPredictionHistory(preds.reverse());
      })
      .catch(() => {});

    void refreshAdaptation();
    return () => {
      active = false;
    };
  }, [refreshAdaptation]);

  const runPipelineForSample = useCallback(
    async (sample: TelemetrySample, isSimulated: boolean, cooldownSeconds = 12) => {
      const observedState = !sample.is_online ? "OFFLINE" : deriveClientNetworkState(sample);
      let updatedWindow: TelemetrySample[] = [];
      setRollingSamples((prev) => {
        updatedWindow = [...prev.slice(-39), sample];
        return updatedWindow;
      });

      try {
        const userSettings = readNetGuardianSettings();
        const prediction = await apiClient.predictNetwork({
          is_simulated: isSimulated,
          horizon_seconds: userSettings.horizonSeconds,
          samples: updatedWindow.length > 0 ? updatedWindow.slice(-8) : [sample],
        });
        setPredictionHistory((p) => [...p.slice(-24), prediction]);

        const adaptation = await apiClient.evaluatePolicy({
          current_state: observedState,
          predicted_state: prediction.predicted_state,
          degradation_probability: prediction.degradation_probability,
          is_online: sample.is_online,
          is_simulated: isSimulated,
          cooldown_seconds: isSimulated ? cooldownSeconds : userSettings.cooldownSeconds,
        });
        setAdaptationPolicy(adaptation.policy);
        setAdaptationEvents(adaptation.recent_events);
        apiScheduler.setDeferNonCritical(adaptation.policy.defer_non_critical_api);

        if (adaptation.policy.prefetch_enabled && sample.is_online) {
          await runPrefetchNow(adaptation.policy.active_mode);
        }
      } catch {
        if (!sample.is_online) {
          apiScheduler.setDeferNonCritical(true);
          setAdaptationPolicy((prev) =>
            prev
              ? {
                  ...prev,
                  active_mode: "OFFLINE",
                  media_quality: "480p",
                  prefetch_enabled: false,
                  defer_non_critical_api: true,
                  offline_first_execution: true,
                }
              : null
          );
        }
      }
    },
    [runPrefetchNow]
  );

  const probeNow = useCallback(async () => {
    const sample = await monitorRef.current.collectSample();
    await runPipelineForSample(sample, false, 12);
  }, [runPipelineForSample]);

  const generateSimulatedSample = useCallback(async () => {
    simTickRef.current += 1;
    const tick = simTickRef.current;
    const cfg = simulationConfig;

    const isIntermittentDrop =
      cfg.preset === "intermittent" && tick % 6 >= 4;
    const isOffline = cfg.preset === "disconnected" || isIntermittentDrop;

    const jitterNoise = (Math.random() - 0.5) * 20;
    const latency = isOffline ? 0 : Math.max(5, Number((cfg.latencyMs + jitterNoise).toFixed(2)));
    const jitter = isOffline ? 0 : Number(Math.max(2, cfg.latencyMs * 0.14 + Math.abs(jitterNoise)).toFixed(2));
    const throughput = isOffline
      ? 0
      : Number(Math.max(0.1, cfg.downloadMbps + (Math.random() - 0.5) * 0.8).toFixed(3));
    const failureRate = isOffline ? 100 : cfg.packetLossPct;
    const successRate = Number((100 - failureRate).toFixed(2));

    const payload: TelemetryCreatePayload = {
      source: "simulated",
      is_simulated: true,
      latency_ms: latency,
      jitter_ms: jitter,
      throughput_mbps: throughput,
      success_rate: successRate,
      failure_rate: failureRate,
      packet_loss_pct: cfg.packetLossPct,
      is_online: !isOffline,
      effective_connection_type: isOffline
        ? "none"
        : throughput < 1.5
        ? "2g"
        : throughput < 4.0
        ? "3g"
        : "4g",
      sample_window_size: 8,
    };

    let saved: TelemetrySample;
    try {
      saved = await apiClient.postTelemetry(payload);
    } catch {
      saved = { ...payload, recorded_at: new Date().toISOString() };
    }
    await runPipelineForSample(saved, true, cfg.preset === "recovery" ? 0 : 8);
  }, [simulationConfig, runPipelineForSample]);

  // Live monitoring loop (paused automatically while simulation is actively feeding)
  useEffect(() => {
    if (!isMonitoring || (simulationActive && !simulationPaused)) return;
    void probeNow();
    const timer = window.setInterval(() => {
      void probeNow();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isMonitoring, simulationActive, simulationPaused, probeNow]);

  // Simulation loop
  useEffect(() => {
    if (!simulationActive || simulationPaused) return;
    void generateSimulatedSample();
    const timer = window.setInterval(() => {
      void generateSimulatedSample();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [simulationActive, simulationPaused, generateSimulatedSample]);

  const applySimulationPreset = useCallback((preset: SimulationPresetId) => {
    setSimulationConfig(SIMULATION_PRESETS[preset].config);
  }, []);

  const startSimulation = useCallback(() => {
    simTickRef.current = 0;
    setSimulationActive(true);
    setSimulationPaused(false);
  }, []);

  const pauseSimulation = useCallback(() => {
    setSimulationPaused((prev) => !prev);
  }, []);

  const stopSimulation = useCallback(() => {
    setSimulationActive(false);
    setSimulationPaused(false);
  }, []);

  const restoreNormalConnectivity = useCallback(() => {
    setSimulationConfig(SIMULATION_PRESETS.recovery.config);
    setSimulationActive(false);
    setSimulationPaused(false);
    void probeNow();
    void triggerRecoverySync();
  }, [probeNow, triggerRecoverySync]);

  const latestSample =
    rollingSamples.length > 0 ? rollingSamples[rollingSamples.length - 1] : null;
  const latestPrediction =
    predictionHistory.length > 0 ? predictionHistory[predictionHistory.length - 1] : null;
  const effectiveOnline = browserOnline && (latestSample ? latestSample.is_online : true);
  const networkState = !effectiveOnline
    ? "OFFLINE"
    : deriveClientNetworkState(latestSample);

  useEffect(() => {
    if (!effectiveOnline) {
      wasOfflineRef.current = true;
    } else if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      void triggerRecoverySync();
    }
  }, [effectiveOnline, triggerRecoverySync]);

  return (
    <NetworkContext.Provider
      value={{
        latestSample,
        rollingSamples,
        latestPrediction,
        predictionHistory,
        adaptationPolicy,
        adaptationEvents,
        prefetchedIds,
        cachedUsageKb,
        lastPrefetchPlan,
        pendingSyncCount,
        networkState,
        isOnline: effectiveOnline,
        isMonitoring,
        setIsMonitoring,
        probeNow,
        runPrefetchNow,
        refreshAdaptation,
        refreshSyncCount,
        triggerRecoverySync,
        simulationActive,
        simulationPaused,
        simulationConfig,
        setSimulationConfig,
        applySimulationPreset,
        startSimulation,
        pauseSimulation,
        stopSimulation,
        restoreNormalConnectivity,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) {
    throw new Error("useNetwork must be used within NetworkProvider");
  }
  return ctx;
}

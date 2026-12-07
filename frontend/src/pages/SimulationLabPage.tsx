import {
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Square,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SIMULATION_PRESETS, useNetwork } from "../context/NetworkContext";
import type { SimulationPresetId } from "../types";

export function SimulationLabPage() {
  const {
    rollingSamples,
    latestSample,
    latestPrediction,
    adaptationPolicy,
    simulationActive,
    simulationPaused,
    simulationConfig,
    setSimulationConfig,
    applySimulationPreset,
    startSimulation,
    pauseSimulation,
    stopSimulation,
    restoreNormalConnectivity,
  } = useNetwork();

  const chartData = rollingSamples.slice(-20).map((s) => ({
    time: new Date(s.recorded_at).toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    latency: s.latency_ms,
    throughput: s.throughput_mbps,
    packetLoss: s.packet_loss_pct,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Network Simulation Lab
            </h1>
            {simulationActive && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {simulationPaused ? "SIMULATION PAUSED" : "SIMULATION RUNNING"}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Inject controlled network conditions into the monitoring, ML prediction, and adaptive decision pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startSimulation}
            disabled={simulationActive && !simulationPaused}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            Start Simulation
          </button>
          <button
            type="button"
            onClick={pauseSimulation}
            disabled={!simulationActive}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-slate-200 transition-colors disabled:opacity-40"
          >
            <Pause className="w-3.5 h-3.5 text-amber-400" />
            {simulationPaused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={stopSimulation}
            disabled={!simulationActive}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-slate-200 transition-colors disabled:opacity-40"
          >
            <Square className="w-3.5 h-3.5 text-rose-400" />
            Stop
          </button>
          <button
            type="button"
            onClick={restoreNormalConnectivity}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-medium text-emerald-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Normal
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
        <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-[#9DBB5E]" />
          Scenario Presets
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(Object.keys(SIMULATION_PRESETS) as SimulationPresetId[]).map((presetKey) => {
            const item = SIMULATION_PRESETS[presetKey];
            const active = simulationConfig.preset === presetKey;
            return (
              <button
                key={presetKey}
                type="button"
                onClick={() => applySimulationPreset(presetKey)}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  active
                    ? "bg-[#6B8A3A]/10 border-[#6B8A3A]/40 text-white"
                    : "bg-[#0A0E06]/60 border-[#2E3D1B] text-slate-300 hover:border-[#3A4A22]"
                }`}
              >
                <div className="text-xs font-semibold">{item.label}</div>
                <div className="text-[11px] text-slate-400 mt-1">{item.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Parameter Sliders + Live Pipeline Reaction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#9DBB5E]" />
            Simulation Parameters
          </h2>

          <label className="block text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Latency (RTT)</span>
              <span className="font-mono text-[#D4E3AE]">{simulationConfig.latencyMs} ms</span>
            </div>
            <input
              type="range"
              min={10}
              max={1200}
              step={10}
              value={simulationConfig.latencyMs}
              onChange={(e) =>
                setSimulationConfig({ ...simulationConfig, latencyMs: Number(e.target.value) })
              }
              className="w-full accent-[#6B8A3A]"
            />
          </label>

          <label className="block text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Download Bandwidth</span>
              <span className="font-mono text-[#D4E3AE]">{simulationConfig.downloadMbps} Mbps</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={50}
              step={0.1}
              value={simulationConfig.downloadMbps}
              onChange={(e) =>
                setSimulationConfig({ ...simulationConfig, downloadMbps: Number(e.target.value) })
              }
              className="w-full accent-[#6B8A3A]"
            />
          </label>

          <label className="block text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Upload Bandwidth</span>
              <span className="font-mono text-[#D4E3AE]">{simulationConfig.uploadMbps} Mbps</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={25}
              step={0.1}
              value={simulationConfig.uploadMbps}
              onChange={(e) =>
                setSimulationConfig({ ...simulationConfig, uploadMbps: Number(e.target.value) })
              }
              className="w-full accent-[#6B8A3A]"
            />
          </label>

          <label className="block text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Packet Loss</span>
              <span className="font-mono text-amber-300">{simulationConfig.packetLossPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={simulationConfig.packetLossPct}
              onChange={(e) =>
                setSimulationConfig({ ...simulationConfig, packetLossPct: Number(e.target.value) })
              }
              className="w-full accent-amber-500"
            />
          </label>

          <label className="block text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Interruption Duration</span>
              <span className="font-mono text-slate-300">
                {simulationConfig.interruptionSeconds}s
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={1}
              value={simulationConfig.interruptionSeconds}
              onChange={(e) =>
                setSimulationConfig({
                  ...simulationConfig,
                  interruptionSeconds: Number(e.target.value),
                })
              }
              className="w-full accent-[#6B8A3A]"
            />
          </label>
        </div>

        {/* Live Prediction & Adaptation Response */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
              <div className="text-xs text-slate-400">Telemetry Source</div>
              <div className="text-base font-semibold text-white mt-1">
                {latestSample?.is_simulated ? "Simulated Lab" : "Live Browser"}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {latestSample ? `${latestSample.latency_ms} ms / ${latestSample.throughput_mbps.toFixed(1)} Mbps` : "—"}
              </div>
            </div>

            <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
              <div className="text-xs text-slate-400">Predicted Risk</div>
              <div className="text-base font-semibold text-amber-300 mt-1">
                {latestPrediction
                  ? `${latestPrediction.predicted_state} (${Math.round(
                      latestPrediction.degradation_probability * 100
                    )}%)`
                  : "—"}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 truncate">
                {latestPrediction?.risk_level ?? "LOW"} risk
              </div>
            </div>

            <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
              <div className="text-xs text-slate-400">Adaptive Policy</div>
              <div className="text-base font-semibold text-[#D4E3AE] mt-1">
                {adaptationPolicy?.active_mode ?? "NORMAL"}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Media: {adaptationPolicy?.media_quality ?? "1080p"} • Prefetch:{" "}
                {adaptationPolicy?.prefetch_enabled ? "ON" : "OFF"}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
            <h2 className="text-sm font-semibold text-white mb-3">
              Live Telemetry Stream (Latency ms)
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1B2610" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#121A0B",
                      borderColor: "#2E3D1B",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="latency"
                    name="Latency (ms)"
                    stroke="#f59e0b"
                    fill="#f59e0b"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

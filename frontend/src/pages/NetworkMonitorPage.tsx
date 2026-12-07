import {
  Activity,
  Gauge,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useNetwork } from "../context/NetworkContext";

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function NetworkMonitorPage() {
  const {
    latestSample,
    rollingSamples,
    networkState,
    isOnline,
    isMonitoring,
    setIsMonitoring,
    probeNow,
  } = useNetwork();

  const chartData = rollingSamples.map((s) => ({
    time: formatShortTime(s.recorded_at),
    latency: s.latency_ms,
    jitter: s.jitter_ms,
    throughput: s.throughput_mbps,
    successRate: s.success_rate,
    failureRate: s.failure_rate,
  }));

  const stateBadgeClass =
    networkState === "NORMAL"
      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
      : networkState === "DEGRADING"
      ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
      : "bg-rose-500/10 text-rose-300 border-rose-500/30";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Network Monitor
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time browser telemetry via Performance API, Resource Timing API, and lightweight backend probes.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            type="button"
            onClick={() => void probeNow()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B2610] hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#9DBB5E]" />
            Probe Now
          </button>
          <button
            type="button"
            onClick={() => setIsMonitoring(!isMonitoring)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              isMonitoring
                ? "bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25"
                : "bg-[#6B8A3A] text-slate-950 hover:bg-[#7CA044]"
            }`}
          >
            {isMonitoring ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause Monitoring
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Resume Monitoring
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Connection</span>
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : (
              <WifiOff className="w-4 h-4 text-rose-400" />
            )}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${stateBadgeClass}`}>
              {networkState}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Type: {latestSample?.effective_connection_type ?? "Not exposed by browser"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Latency (RTT)</span>
            <Activity className="w-4 h-4 text-[#9DBB5E]" />
          </div>
          <div className="text-2xl font-semibold text-white mt-1.5">
            {latestSample ? `${latestSample.latency_ms} ms` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Source: {latestSample?.is_simulated ? "Simulated" : "Live Browser"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Jitter</span>
            <Radio className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-semibold text-white mt-1.5">
            {latestSample ? `${latestSample.jitter_ms} ms` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Rolling window ({latestSample?.sample_window_size ?? 0} probes)
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Est. Throughput</span>
            <Gauge className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-semibold text-white mt-1.5">
            {latestSample ? `${latestSample.throughput_mbps.toFixed(2)} Mbps` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Resource Timing + Probe</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Success / Failure Rate</div>
          <div className="text-2xl font-semibold text-white mt-1.5">
            {latestSample ? `${latestSample.success_rate}%` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Failure: {latestSample ? `${latestSample.failure_rate}%` : "—"}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latency & Jitter */}
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">
            Live Latency &amp; Jitter (ms)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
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
                <Line
                  type="monotone"
                  dataKey="latency"
                  name="Latency (ms)"
                  stroke="#9DBB5E"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="jitter"
                  name="Jitter (ms)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Throughput */}
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">
            Estimated Throughput (Mbps)
          </h2>
          <div className="h-64">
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
                  dataKey="throughput"
                  name="Throughput (Mbps)"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Request Success vs Failure Rate */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
        <h2 className="text-sm font-semibold text-white mb-4">
          Request Success &amp; Failure Rate (%)
        </h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1B2610" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#121A0B",
                  borderColor: "#2E3D1B",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="successRate"
                name="Success (%)"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="failureRate"
                name="Failure (%)"
                stroke="#f43f5e"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Telemetry Table */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Recent Network Measurements</h2>
          <span className="text-xs text-slate-400">
            Showing latest {Math.min(10, rollingSamples.length)} samples
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Latency</th>
                <th className="px-4 py-3">Jitter</th>
                <th className="px-4 py-3">Throughput</th>
                <th className="px-4 py-3">Success</th>
                <th className="px-4 py-3">Effective Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {rollingSamples.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    Collecting initial browser telemetry...
                  </td>
                </tr>
              ) : (
                [...rollingSamples]
                  .reverse()
                  .slice(0, 10)
                  .map((sample, idx) => (
                    <tr key={`${sample.recorded_at}-${idx}`} className="hover:bg-[#1B2610]/40">
                      <td className="px-4 py-2.5 font-mono text-slate-400">
                        {formatShortTime(sample.recorded_at)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            sample.is_simulated
                              ? "bg-amber-500/10 text-amber-300 border border-amber-500/25"
                              : "bg-[#6B8A3A]/10 text-[#D4E3AE] border border-[#6B8A3A]/25"
                          }`}
                        >
                          {sample.is_simulated ? "Simulated" : "Live Browser"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">{sample.latency_ms} ms</td>
                      <td className="px-4 py-2.5">{sample.jitter_ms} ms</td>
                      <td className="px-4 py-2.5">{sample.throughput_mbps.toFixed(2)} Mbps</td>
                      <td className="px-4 py-2.5">{sample.success_rate}%</td>
                      <td className="px-4 py-2.5">
                        {sample.effective_connection_type ?? "—"}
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

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  Gauge,
  Server,
  ShieldCheck,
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
import { useNetwork } from "../context/NetworkContext";
import { apiClient } from "../services/api";

export function OverviewPage() {
  const {
    latestSample,
    rollingSamples,
    latestPrediction,
    adaptationPolicy,
    prefetchedIds,
    networkState,
    isOnline,
  } = useNetwork();

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: apiClient.getHealth,
    refetchInterval: 10000,
  });

  const coursesQuery = useQuery({
    queryKey: ["courses"],
    queryFn: apiClient.getCourses,
  });

  const totalCourses = coursesQuery.data?.length ?? 0;
  const totalLessons =
    coursesQuery.data?.reduce((acc, course) => acc + course.lesson_count, 0) ?? 0;
  const completedLessons =
    coursesQuery.data?.reduce((acc, course) => acc + course.completed_lessons, 0) ?? 0;

  const chartData = rollingSamples.slice(-15).map((s) => ({
    time: new Date(s.recorded_at).toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    latency: s.latency_ms,
    throughput: s.throughput_mbps,
  }));

  const statusColor =
    !isOnline || networkState === "OFFLINE" || networkState === "CRITICAL"
      ? "text-rose-400"
      : networkState === "DEGRADING"
      ? "text-amber-400"
      : "text-emerald-400";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            NetGuardian Command Overview
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live browser network telemetry, relational learning state, and adaptive system readiness.
          </p>
        </div>
        <Link
          to="/learning"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 font-medium text-sm transition-colors self-start"
        >
          <BookOpen className="w-4 h-4" />
          Open Learning Dashboard
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Prominent Network Status Card */}
      <div className="rounded-xl bg-gradient-to-br from-slate-900 to-[#121A0B] border border-[#2E3D1B] p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-[#6B8A3A]/10 border border-[#6B8A3A]/20 text-[#9DBB5E]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Network Status ({latestSample?.is_simulated ? "Simulated" : "Live Browser"})
              </div>
              <div className={`text-xl font-semibold mt-0.5 ${statusColor}`}>
                {healthQuery.isLoading
                  ? "Checking backend..."
                  : isOnline
                  ? `CONNECTED — ${networkState}`
                  : "OFFLINE / UNREACHABLE"}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Measured via Performance API &amp; backend probes. Prediction engine attaches in Phase 3.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="px-3.5 py-2.5 rounded-lg bg-[#0A0E06]/70 border border-[#2E3D1B]/80">
              <div className="text-slate-500 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#9DBB5E]" />
                Latency
              </div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                {latestSample ? `${latestSample.latency_ms} ms` : "—"}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-[#0A0E06]/70 border border-[#2E3D1B]/80">
              <div className="text-slate-500 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                Throughput
              </div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                {latestSample ? `${latestSample.throughput_mbps.toFixed(2)} Mbps` : "—"}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-[#0A0E06]/70 border border-[#2E3D1B]/80">
              <div className="text-slate-500 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-blue-400" />
                Failure Rate
              </div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                {latestSample ? `${latestSample.failure_rate}%` : "—"}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-lg bg-[#0A0E06]/70 border border-[#2E3D1B]/80">
              <div className="text-slate-500 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                Predicted Risk
              </div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                {latestPrediction
                  ? `${latestPrediction.risk_level} (${Math.round(
                      latestPrediction.degradation_probability * 100
                    )}%)`
                  : "Evaluating..."}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Latency Chart + Learning Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">
              Real-Time Network Performance (Latency ms)
            </h2>
            <Link to="/monitor" className="text-xs text-[#9DBB5E] hover:text-[#D4E3AE]">
              Open Network Monitor →
            </Link>
          </div>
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
                  stroke="#9DBB5E"
                  fill="#6B8A3A"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
            <div className="text-xs text-slate-400">Enrolled Courses</div>
            <div className="text-2xl font-semibold text-white mt-1">
              {coursesQuery.isLoading ? "—" : totalCourses}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {completedLessons} / {totalLessons} lessons completed
            </div>
          </div>

          <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
            <div className="text-xs text-slate-400">Adaptive Mode &amp; Prefetch</div>
            <div className="text-2xl font-semibold text-[#D4E3AE] mt-1">
              {adaptationPolicy?.active_mode ?? "NORMAL"}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Media: {adaptationPolicy?.media_quality ?? "1080p"} • {prefetchedIds.length} prefetched
            </div>
          </div>
        </div>
      </div>

      {/* Implementation Roadmap Status */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
        <h2 className="text-sm font-semibold text-white">Incremental Build Status</h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Phase 1: Project Foundation, FastAPI, Database &amp; Learning Workspace</span>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Phase 2: Browser Network Monitoring &amp; Telemetry APIs</span>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Phase 3: Random Forest Degradation Predictor &amp; Baseline</span>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Phase 4: Adaptive Decision Engine, Prefetch &amp; Media</span>
          </div>
        </div>
      </div>
    </div>
  );
}

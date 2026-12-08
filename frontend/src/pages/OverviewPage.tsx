import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Cpu,
  Database,
  FlaskConical,
  Gauge,
  HardDriveDownload,
  Layers,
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

  const [chartMetric, setChartMetric] = useState<"latency" | "throughput">("latency");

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
                Measured via Performance API &amp; backend probes with real-time Random Forest prediction.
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

      {/* Real-time Telemetry Chart + Learning Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-white">
                {chartMetric === "latency"
                  ? "Real-Time Latency (ms)"
                  : "Real-Time Throughput (Mbps)"}
              </h2>
              <div className="inline-flex rounded-md overflow-hidden border border-[#2E3D1B] text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartMetric("latency")}
                  className={`px-2.5 py-1 transition-colors ${
                    chartMetric === "latency"
                      ? "bg-[#6B8A3A] text-slate-950 font-semibold"
                      : "bg-[#0A0E06] text-slate-400 hover:text-white"
                  }`}
                >
                  Latency
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("throughput")}
                  className={`px-2.5 py-1 transition-colors ${
                    chartMetric === "throughput"
                      ? "bg-[#6B8A3A] text-slate-950 font-semibold"
                      : "bg-[#0A0E06] text-slate-400 hover:text-white"
                  }`}
                >
                  Throughput
                </button>
              </div>
            </div>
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
                  dataKey={chartMetric}
                  name={chartMetric === "latency" ? "Latency (ms)" : "Throughput (Mbps)"}
                  stroke={chartMetric === "latency" ? "#9DBB5E" : "#34d399"}
                  fill={chartMetric === "latency" ? "#6B8A3A" : "#10b981"}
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

          <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
            <div className="text-xs text-slate-400">Jitter &amp; ML Horizon</div>
            <div className="text-lg font-semibold text-white mt-1">
              {latestSample ? `${latestSample.jitter_ms} ms jitter` : "Measuring..."}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {latestPrediction
                ? `Forecast: ${latestPrediction.predicted_state} (${latestPrediction.prediction_horizon_seconds}s horizon)`
                : "15s prediction horizon"}
            </div>
          </div>
        </div>
      </div>

      {/* Course Progress Snapshot */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Active Learning Tracks</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Offline-ready courses with narrated lecture videos &amp; checkpoint quizzes
            </p>
          </div>
          <Link to="/learning" className="text-xs text-[#9DBB5E] hover:text-[#D4E3AE]">
            View All Courses →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(coursesQuery.data ?? []).map((course) => (
            <Link
              key={course.id}
              to="/learning"
              className="p-4 rounded-lg bg-[#0A0E06]/70 border border-[#2E3D1B] hover:border-[#6B8A3A]/50 transition-colors flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#9DBB5E] font-medium">
                  {course.category} • {course.difficulty}
                </div>
                <div className="text-sm font-medium text-white mt-1 line-clamp-2">
                  {course.title}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span>
                    {course.completed_lessons}/{course.lesson_count} lessons
                  </span>
                  <span className="text-slate-200 font-medium">{course.progress_percent}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#2E3D1B] overflow-hidden">
                  <div
                    className="h-full bg-[#6B8A3A] rounded-full transition-all"
                    style={{ width: `${course.progress_percent}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Navigation Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/prediction"
          className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 hover:border-[#6B8A3A]/50 p-4 transition-colors"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4E3AE]">
            <Cpu className="w-4 h-4 text-[#9DBB5E]" />
            Prediction Engine
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Inspect Random Forest feature importance &amp; 15s risk forecast.
          </p>
        </Link>
        <Link
          to="/resources"
          className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 hover:border-[#6B8A3A]/50 p-4 transition-colors"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4E3AE]">
            <Layers className="w-4 h-4 text-[#9DBB5E]" />
            Resource Manager
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Preview per-lesson narrated videos &amp; smart prefetch budgets.
          </p>
        </Link>
        <Link
          to="/simulation"
          className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 hover:border-[#6B8A3A]/50 p-4 transition-colors"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4E3AE]">
            <FlaskConical className="w-4 h-4 text-[#9DBB5E]" />
            Simulation Lab
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Inject latency, congestion, or packet loss to test adaptation.
          </p>
        </Link>
        <Link
          to="/offline"
          className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 hover:border-[#6B8A3A]/50 p-4 transition-colors"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4E3AE]">
            <HardDriveDownload className="w-4 h-4 text-[#9DBB5E]" />
            Offline Center
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Browse IndexedDB cached lessons &amp; offline sync readiness.
          </p>
        </Link>
      </div>
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Play, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiClient } from "../services/api";

export function AnalyticsPage() {
  const queryClient = useQueryClient();

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: apiClient.getAnalytics,
  });

  const benchmarkMutation = useMutation({
    mutationFn: () => apiClient.runBenchmark("gradual_congestion_to_offline"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });

  const data = analyticsQuery.data;
  const normal = data?.latest_benchmark_pair.find((b) => b.mode === "normal");
  const adaptive = data?.latest_benchmark_pair.find((b) => b.mode === "adaptive");

  const comparisonChartData =
    normal && adaptive
      ? [
          {
            metric: "Failed Requests",
            Normal: normal.failed_requests,
            Adaptive: adaptive.failed_requests,
          },
          {
            metric: "Availability (%)",
            Normal: normal.resource_availability_pct,
            Adaptive: adaptive.resource_availability_pct,
          },
          {
            metric: "Data (×100 KB)",
            Normal: Number((normal.data_transferred_kb / 100).toFixed(1)),
            Adaptive: Number((adaptive.data_transferred_kb / 100).toFixed(1)),
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Analytics &amp; Performance Benchmarks
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Measured comparison between Normal reactive execution and NetGuardian Adaptive mode.
          </p>
        </div>

        <button
          type="button"
          onClick={() => benchmarkMutation.mutate()}
          disabled={benchmarkMutation.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors disabled:opacity-50 self-start"
        >
          <Play className="w-3.5 h-3.5" />
          {benchmarkMutation.isPending ? "Running Benchmark..." : "Run Controlled Benchmark"}
        </button>
      </div>

      {/* Measured System Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Telemetry Samples</div>
          <div className="text-2xl font-semibold text-white mt-1">
            {data?.total_telemetry_samples ?? "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {data ? `${data.live_samples} live / ${data.simulated_samples} sim` : ""}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">ML Predictions</div>
          <div className="text-2xl font-semibold text-white mt-1">
            {data?.total_predictions ?? "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Precision:{" "}
            {data?.model_metrics
              ? `${(data.model_metrics.random_forest.precision * 100).toFixed(1)}%`
              : "—"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Adaptation Transitions</div>
          <div className="text-2xl font-semibold text-[#D4E3AE] mt-1">
            {data?.total_adaptation_events ?? "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            FPR:{" "}
            {data?.model_metrics
              ? `${(data.model_metrics.random_forest.false_positive_rate * 100).toFixed(1)}%`
              : "—"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Synced Operations</div>
          <div className="text-2xl font-semibold text-emerald-300 mt-1">
            {data?.total_sync_operations ?? "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Recovery: {adaptive ? `${adaptive.sync_recovery_ms} ms` : "—"}
          </div>
        </div>
      </div>

      {/* Normal vs Adaptive Comparison Cards + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#9DBB5E]" />
            Normal vs. NetGuardian Adaptive (12-Step Degraded Trace)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1B2610" />
                <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121A0B",
                    borderColor: "#2E3D1B",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend />
                <Bar dataKey="Normal" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Adaptive" fill="#6B8A3A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Measured Trace Summary
          </h2>
          {normal && adaptive ? (
            <div className="space-y-3 text-xs">
              <div className="flex justify-between p-3 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                <span className="text-slate-400">Failed Requests</span>
                <span>
                  <span className="text-rose-300">{normal.failed_requests}</span> →{" "}
                  <span className="text-emerald-300 font-semibold">{adaptive.failed_requests}</span>
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                <span className="text-slate-400">Resource Availability</span>
                <span>
                  <span className="text-rose-300">{normal.resource_availability_pct}%</span> →{" "}
                  <span className="text-emerald-300 font-semibold">
                    {adaptive.resource_availability_pct}%
                  </span>
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                <span className="text-slate-400">Task Completion Time</span>
                <span>
                  <span className="text-rose-300">{normal.task_completion_ms} ms</span> →{" "}
                  <span className="text-[#D4E3AE] font-semibold">
                    {adaptive.task_completion_ms} ms
                  </span>
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                <span className="text-slate-400">Data Transferred</span>
                <span>
                  <span className="text-rose-300">{normal.data_transferred_kb} KB</span> →{" "}
                  <span className="text-[#D4E3AE] font-semibold">
                    {adaptive.data_transferred_kb} KB
                  </span>
                </span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Loading benchmark comparison...</div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BrainCircuit,
  Clock,
  Info,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useNetwork } from "../context/NetworkContext";
import { apiClient } from "../services/api";

function formatShortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function PredictionEnginePage() {
  const { latestPrediction, predictionHistory, networkState } = useNetwork();

  const metricsQuery = useQuery({
    queryKey: ["model-metrics"],
    queryFn: apiClient.getModelMetrics,
    staleTime: 60000,
  });

  const metrics = metricsQuery.data?.metrics ?? null;
  const probPct = latestPrediction
    ? Math.round(latestPrediction.degradation_probability * 100)
    : 0;

  const riskBadgeClass =
    latestPrediction?.risk_level === "HIGH"
      ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
      : latestPrediction?.risk_level === "MEDIUM"
      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";

  const featureData = (latestPrediction?.top_features ?? metrics?.feature_importances.slice(0, 6) ?? []).map(
    (item) => ({
      name: item.feature.replace(/_/g, " "),
      importance: Number((item.importance * 100).toFixed(1)),
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Prediction Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Short-term Random Forest connectivity degradation predictor with time-windowed trend features.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1B2610] border border-[#2E3D1B] text-xs text-slate-300 self-start">
          <BrainCircuit className="w-3.5 h-3.5 text-[#9DBB5E]" />
          <span>Model: {latestPrediction?.model_version ?? metrics?.model_version ?? "rf-v1.0.0"}</span>
        </div>
      </div>

      {/* Live Prediction Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Current Network State</div>
          <div className="text-xl font-semibold text-white mt-1.5">{networkState}</div>
          <div className="text-[11px] text-slate-500 mt-1">Observed from live probes</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400">Predicted State</div>
          <div className="text-xl font-semibold text-[#D4E3AE] mt-1.5">
            {latestPrediction?.predicted_state ?? "NORMAL"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {latestPrediction?.used_ml_model ? "Random Forest inference" : "Threshold baseline"}
          </div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Degradation Probability</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-center gap-2.5 mt-1.5">
            <span className="text-xl font-semibold text-white">{probPct}%</span>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${riskBadgeClass}`}>
              {latestPrediction?.risk_level ?? "LOW"} RISK
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Probabilistic estimate (not a guarantee)</div>
        </div>

        <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Prediction Horizon</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-semibold text-white mt-1.5">
            {latestPrediction?.prediction_horizon_seconds ?? 15}s ahead
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Proactive adaptation window</div>
        </div>
      </div>

      {/* Explanation Banner */}
      <div className="rounded-xl bg-[#1B2610]/70 border border-[#2E3D1B] p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#9DBB5E] mt-0.5 shrink-0" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <span className="font-semibold text-white">Prediction Rationale: </span>
          {latestPrediction?.explanation ?? "Waiting for sufficient telemetry probes to evaluate trend features."}
        </div>
      </div>

      {/* Feature Importance + Model Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#9DBB5E]" />
            Top Predictive Features (%)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={featureData} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1B2610" />
                <XAxis type="number" stroke="#64748b" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={11} width={130} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#121A0B",
                    borderColor: "#2E3D1B",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="importance" name="Importance (%)" fill="#6B8A3A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Evaluation Metrics */}
        <div className="lg:col-span-6 rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Random Forest vs. Threshold Baseline
            </h2>
            {metrics && (
              <span className="text-[11px] text-slate-400">
                Test set: {metrics.test_samples} windows
              </span>
            )}
          </div>

          {metrics ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-[#2E3D1B]">
                    <tr>
                      <th className="py-2">Metric</th>
                      <th className="py-2">Random Forest</th>
                      <th className="py-2">Threshold Baseline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-200">
                    <tr>
                      <td className="py-2 text-slate-400">Precision</td>
                      <td className="py-2 font-medium">{(metrics.random_forest.precision * 100).toFixed(1)}%</td>
                      <td className="py-2">{(metrics.threshold_baseline.precision * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-400">Recall</td>
                      <td className="py-2 font-medium">{(metrics.random_forest.recall * 100).toFixed(1)}%</td>
                      <td className="py-2">{(metrics.threshold_baseline.recall * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-400">F1-Score</td>
                      <td className="py-2 font-medium text-[#D4E3AE]">{(metrics.random_forest.f1_score * 100).toFixed(1)}%</td>
                      <td className="py-2">{(metrics.threshold_baseline.f1_score * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-400">False-Positive Rate</td>
                      <td className="py-2 font-medium">{(metrics.random_forest.false_positive_rate * 100).toFixed(1)}%</td>
                      <td className="py-2">{(metrics.threshold_baseline.false_positive_rate * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-400">Avg Prediction Lead Time</td>
                      <td className="py-2 font-medium">{metrics.random_forest.avg_lead_time_seconds} s</td>
                      <td className="py-2">{metrics.threshold_baseline.avg_lead_time_seconds} s</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
                <div className="p-2 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                  <div className="text-[10px] text-slate-500">TP</div>
                  <div className="font-semibold text-emerald-300">{metrics.random_forest.confusion_matrix.tp}</div>
                </div>
                <div className="p-2 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                  <div className="text-[10px] text-slate-500">TN</div>
                  <div className="font-semibold text-slate-200">{metrics.random_forest.confusion_matrix.tn}</div>
                </div>
                <div className="p-2 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                  <div className="text-[10px] text-slate-500">FP</div>
                  <div className="font-semibold text-amber-300">{metrics.random_forest.confusion_matrix.fp}</div>
                </div>
                <div className="p-2 rounded-lg bg-[#0A0E06] border border-[#2E3D1B]">
                  <div className="text-[10px] text-slate-500">FN</div>
                  <div className="font-semibold text-rose-300">{metrics.random_forest.confusion_matrix.fn}</div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400 py-8 text-center">
              Model evaluation metrics will appear once training completes (`ml/metrics.json`).
            </div>
          )}
        </div>
      </div>

      {/* Recent Predictions Table */}
      <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3D1B] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Recent Predictions</h2>
          <span className="text-xs text-slate-400">Latest {Math.min(10, predictionHistory.length)} evaluations</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1B2610]/70 text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Current</th>
                <th className="px-4 py-3">Predicted</th>
                <th className="px-4 py-3">Probability</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E3D1B]/70 text-slate-300">
              {predictionHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Waiting for predictions...
                  </td>
                </tr>
              ) : (
                [...predictionHistory]
                  .reverse()
                  .slice(0, 10)
                  .map((p) => (
                    <tr key={p.id} className="hover:bg-[#1B2610]/40">
                      <td className="px-4 py-2.5 font-mono text-slate-400">
                        {formatShortTime(p.created_at)}
                      </td>
                      <td className="px-4 py-2.5">{p.current_state}</td>
                      <td className="px-4 py-2.5 font-medium text-[#D4E3AE]">{p.predicted_state}</td>
                      <td className="px-4 py-2.5">{Math.round(p.degradation_probability * 100)}%</td>
                      <td className="px-4 py-2.5">{p.risk_level}</td>
                      <td className="px-4 py-2.5 text-slate-400 max-w-md truncate">{p.explanation}</td>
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

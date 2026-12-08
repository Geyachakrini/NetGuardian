export type NetworkMode = "NORMAL" | "DEGRADING" | "CRITICAL" | "OFFLINE";

export interface HealthStatus {
  status: string;
  app_name: string;
  environment: string;
  database_connected: boolean;
  timestamp: string;
}

export interface UserProfile {
  id: number;
  username: string;
  full_name: string;
  email: string;
  role: string;
}

export interface CourseSummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  instructor: string;
  category: string;
  difficulty: string;
  estimated_hours: number;
  lesson_count: number;
  completed_lessons: number;
  progress_percent: number;
}

export interface QuizQuestionItem {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface LessonItem {
  id: number;
  course_id: number;
  order_index: number;
  title: string;
  summary: string;
  content_markdown: string;
  duration_minutes: number;
  duration_seconds?: number;
  estimated_size_kb: number;
  priority: "critical" | "high" | "medium" | "low" | string;
  quiz_question: string;
  quiz_options: string[];
  quiz_correct_index: number;
  quiz_questions?: QuizQuestionItem[];
}

export interface CourseDetail extends CourseSummary {
  lessons: LessonItem[];
}

export interface ProgressItem {
  lesson_id: number;
  course_id: number;
  completed: boolean;
  progress_percent: number;
  notes: string;
  selected_quiz_answer: number | null;
  quiz_score: number | null;
  version: number;
  last_accessed_at: string;
  updated_at: string;
}

export interface ProgressUpdatePayload {
  lesson_id: number;
  completed?: boolean;
  progress_percent?: number;
  notes?: string;
  selected_quiz_answer?: number;
  quiz_answers?: number[];
  client_version?: number;
}

export type TelemetrySource = "live_browser" | "simulated";

export interface TelemetrySample {
  id?: number;
  source: TelemetrySource;
  is_simulated: boolean;
  latency_ms: number;
  jitter_ms: number;
  throughput_mbps: number;
  success_rate: number;
  failure_rate: number;
  packet_loss_pct: number;
  is_online: boolean;
  effective_connection_type: string | null;
  sample_window_size: number;
  recorded_at: string;
}

export interface TelemetryCreatePayload {
  source: TelemetrySource;
  is_simulated: boolean;
  latency_ms: number;
  jitter_ms: number;
  throughput_mbps: number;
  success_rate: number;
  failure_rate: number;
  packet_loss_pct: number;
  is_online: boolean;
  effective_connection_type: string | null;
  sample_window_size: number;
}

export interface NetworkStatusSummary {
  has_data: boolean;
  source: TelemetrySource;
  is_simulated: boolean;
  network_state: NetworkMode;
  is_online: boolean;
  latency_ms: number | null;
  jitter_ms: number | null;
  throughput_mbps: number | null;
  success_rate: number | null;
  failure_rate: number | null;
  packet_loss_pct: number | null;
  effective_connection_type: string | null;
  rolling_avg_latency_ms: number | null;
  rolling_avg_throughput_mbps: number | null;
  sample_count: number;
  last_recorded_at: string | null;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
}

export interface PredictionResult {
  id: number;
  source: TelemetrySource;
  is_simulated: boolean;
  current_state: NetworkMode;
  predicted_state: NetworkMode;
  degradation_probability: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH" | string;
  prediction_horizon_seconds: number;
  model_version: string;
  used_ml_model: boolean;
  explanation: string;
  top_features: FeatureImportanceItem[];
  created_at: string;
}

export interface ClassifierMetrics {
  precision: number;
  recall: number;
  f1_score: number;
  false_positive_rate: number;
  avg_lead_time_seconds: number;
  confusion_matrix: {
    tn: number;
    fp: number;
    fn: number;
    tp: number;
  };
}

export interface ModelMetricsPayload {
  model_version: string;
  prediction_horizon_seconds: number;
  trained_at: string;
  train_samples: number;
  test_samples: number;
  positive_rate_test: number;
  random_forest: ClassifierMetrics;
  threshold_baseline: ClassifierMetrics;
  feature_importances: FeatureImportanceItem[];
}

export interface ModelMetricsResponse {
  available: boolean;
  metrics: ModelMetricsPayload | null;
}

export type MediaQuality = "1080p" | "720p" | "480p";

export interface AdaptationPolicyState {
  active_mode: NetworkMode;
  media_quality: MediaQuality;
  prefetch_enabled: boolean;
  defer_non_critical_api: boolean;
  offline_first_execution: boolean;
  sync_interval_seconds: number;
  cooldown_active: boolean;
  cooldown_remaining_seconds: number;
  last_transition_reason: string;
  updated_at: string;
}

export interface AdaptationEventItem {
  id: number;
  previous_mode: NetworkMode;
  new_mode: NetworkMode;
  trigger_reason: string;
  degradation_probability: number;
  media_quality: MediaQuality;
  prefetch_enabled: boolean;
  defer_non_critical_api: boolean;
  sync_interval_seconds: number;
  is_simulated: boolean;
  created_at: string;
}

export interface AdaptationStatusResponse {
  policy: AdaptationPolicyState;
  recent_events: AdaptationEventItem[];
}

export interface ResourceItem {
  id: string;
  title: string;
  resource_type: string;
  priority: "critical" | "high" | "medium" | "low" | string;
  size_kb: number;
  ttl_seconds: number;
  url: string;
  quality: MediaQuality | null;
  lesson_id: number | null;
}

export interface PrefetchPlanItem {
  resource: ResourceItem;
  action: "prefetch" | "skip_cached" | "defer_budget" | "defer_mode" | string;
  reason: string;
}

export interface PrefetchPlanResponse {
  mode: NetworkMode;
  max_budget_kb: number;
  selected_count: number;
  selected_size_kb: number;
  items: PrefetchPlanItem[];
}

export interface SyncBatchResponse {
  processed_count: number;
  completed_count: number;
  conflict_count: number;
  failed_count: number;
  results: Array<{
    idempotency_key: string;
    status: "completed" | "already_processed" | "conflict" | "failed" | string;
    server_version: number | null;
    detail: string;
  }>;
}

export interface SyncStatusResponse {
  total_processed: number;
  completed_count: number;
  conflict_count: number;
  failed_count: number;
  last_synced_at: string | null;
}

export type SimulationPresetId =
  | "stable_wifi"
  | "slow_network"
  | "high_latency"
  | "packet_loss"
  | "intermittent"
  | "disconnected"
  | "recovery";

export interface SimulationConfig {
  preset: SimulationPresetId;
  latencyMs: number;
  downloadMbps: number;
  uploadMbps: number;
  packetLossPct: number;
  interruptionSeconds: number;
}

export interface BenchmarkRunItem {
  id: number;
  scenario_name: string;
  mode: "normal" | "adaptive" | string;
  failed_requests: number;
  total_requests: number;
  task_completion_ms: number;
  resource_availability_pct: number;
  data_transferred_kb: number;
  sync_recovery_ms: number;
  created_at: string;
}

export interface AnalyticsSummaryResponse {
  total_telemetry_samples: number;
  live_samples: number;
  simulated_samples: number;
  total_predictions: number;
  total_adaptation_events: number;
  total_sync_operations: number;
  model_metrics: ModelMetricsPayload | null;
  latest_benchmark_pair: BenchmarkRunItem[];
  benchmark_history: BenchmarkRunItem[];
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

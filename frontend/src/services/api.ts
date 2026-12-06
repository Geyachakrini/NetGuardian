import type {
  AdaptationStatusResponse,
  AnalyticsSummaryResponse,
  AuthTokenResponse,
  BenchmarkRunItem,
  CourseDetail,
  CourseSummary,
  HealthStatus,
  LessonItem,
  ModelMetricsResponse,
  NetworkMode,
  NetworkStatusSummary,
  PredictionResult,
  PrefetchPlanResponse,
  ProgressItem,
  ProgressUpdatePayload,
  ResourceItem,
  SyncBatchResponse,
  SyncStatusResponse,
  TelemetryCreatePayload,
  TelemetrySample,
  UserProfile,
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
export const AUTH_TOKEN_KEY = "netguardian_auth_token";

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API ${response.status}: ${text || response.statusText}`);
  }
  return response.json() as Promise<T>;
}

export const apiClient = {
  getHealth: () => request<HealthStatus>("/health"),
  login: (payload: { email_or_username: string; password: string }) =>
    request<AuthTokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  register: (payload: {
    username: string;
    full_name: string;
    email: string;
    password: string;
  }) =>
    request<AuthTokenResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMe: () => request<UserProfile>("/auth/me"),
  getProfile: () => request<UserProfile>("/profile"),
  getCourses: () => request<CourseSummary[]>("/courses"),
  getCourseDetail: (courseId: number) => request<CourseDetail>(`/courses/${courseId}`),
  getLessons: (courseId?: number) =>
    request<LessonItem[]>(courseId ? `/lessons?course_id=${courseId}` : "/lessons"),
  getProgress: () => request<ProgressItem[]>("/progress"),
  updateProgress: (payload: ProgressUpdatePayload) =>
    request<ProgressItem>("/progress", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  pingNetwork: () =>
    request<{ ok: boolean; server_time: string; payload_padding: string }>("/network/ping"),
  postTelemetry: (payload: TelemetryCreatePayload) =>
    request<TelemetrySample>("/network/telemetry", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getNetworkStatus: (isSimulated?: boolean) =>
    request<NetworkStatusSummary>(
      isSimulated === undefined ? "/network/status" : `/network/status?is_simulated=${isSimulated}`
    ),
  getNetworkHistory: (limit = 40, isSimulated?: boolean) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (isSimulated !== undefined) {
      params.set("is_simulated", String(isSimulated));
    }
    return request<TelemetrySample[]>(`/network/history?${params.toString()}`);
  },
  predictNetwork: (payload: {
    is_simulated?: boolean;
    horizon_seconds?: number;
    samples?: TelemetrySample[];
  }) =>
    request<PredictionResult>("/network/predict", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getPredictions: (limit = 25, isSimulated?: boolean) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (isSimulated !== undefined) {
      params.set("is_simulated", String(isSimulated));
    }
    return request<PredictionResult[]>(`/network/predictions?${params.toString()}`);
  },
  getModelMetrics: () => request<ModelMetricsResponse>("/network/model-metrics"),
  evaluatePolicy: (payload: {
    current_state: NetworkMode;
    predicted_state: NetworkMode;
    degradation_probability: number;
    is_online: boolean;
    is_simulated?: boolean;
    cooldown_seconds?: number;
  }) =>
    request<AdaptationStatusResponse>("/adaptation/policy", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAdaptationStatus: () => request<AdaptationStatusResponse>("/adaptation/status"),
  getResources: () => request<ResourceItem[]>("/resources"),
  planPrefetch: (payload: {
    mode: NetworkMode;
    max_budget_kb: number;
    already_cached_ids: string[];
  }) =>
    request<PrefetchPlanResponse>("/resources/prefetch", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  syncBatch: (payload: {
    operations: Array<{
      idempotency_key: string;
      operation_type: "progress_update" | "quiz_submit" | "note_save";
      payload: Record<string, unknown>;
      client_version?: number;
    }>;
  }) =>
    request<SyncBatchResponse>("/sync", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getSyncStatus: () => request<SyncStatusResponse>("/sync/status"),
  getAnalytics: () => request<AnalyticsSummaryResponse>("/analytics"),
  runBenchmark: (scenarioName = "gradual_congestion_to_offline") =>
    request<BenchmarkRunItem[]>(`/analytics/benchmark?scenario_name=${encodeURIComponent(scenarioName)}`, {
      method: "POST",
    }),
};

# NetGuardian REST API Documentation

Base URL: `/api` (FastAPI Swagger UI available at `/docs`).

## Health & Learning
- `GET /api/health` — Backend & database health check.
- `GET /api/profile` — Active student profile.
- `GET /api/courses` — List enrolled courses with progress aggregates.
- `GET /api/courses/{course_id}` — Detailed course view with lessons.
- `GET /api/lessons` — List lessons (optional `?course_id=`).
- `GET /api/progress` — List user progress records.
- `POST /api/progress` — Upsert lesson progress/notes/quiz with optimistic `client_version` conflict detection (`409` if stale).

## Network Monitoring
- `GET /api/network/ping` — Lightweight probe endpoint for RTT and throughput estimation.
- `POST /api/network/telemetry` — Record `live_browser` or `simulated` telemetry sample.
- `GET /api/network/status` — Current status and rolling averages (filterable by `is_simulated`).
- `GET /api/network/history` — Chronological telemetry samples (`limit`, `is_simulated`).

## Prediction Engine
- `POST /api/network/predict` — Run Random Forest degradation prediction on a telemetry window.
- `GET /api/network/predictions` — Recent prediction records.
- `GET /api/network/model-metrics` — Evaluation metrics (`Random Forest` vs. `Threshold Baseline`).

## Adaptive Decision Engine & Resources
- `POST /api/adaptation/policy` — Evaluate active mode with hysteresis and cooldowns.
- `GET /api/adaptation/status` — Active policy and recent `AdaptationEvent` transitions.
- `GET /api/resources` — Prioritized learning & adaptive media catalog.
- `POST /api/resources/prefetch` — Compute budget-aware prefetch plan.
- `GET /api/resources/media/{quality}` — Fetch distinct `1080p`, `720p`, or `480p` media segments.

## Synchronization & Analytics
- `POST /api/sync` — Batch idempotent sync with `idempotency_key` deduplication and version conflict detection.
- `GET /api/sync/status` — Sync operation counts and history.
- `GET /api/analytics` — Measured system counters, ML metrics, and benchmark comparisons.
- `POST /api/analytics/benchmark` — Run controlled Normal vs. Adaptive trace benchmark.

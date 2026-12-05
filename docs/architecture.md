# NetGuardian System Architecture

## 1. Overview

NetGuardian implements **SNH-WD-04 — WebPulse: Predictive Network-Aware Application** using a modular monolithic architecture:

- **Frontend (`frontend/`)**: React + TypeScript + Vite + Tailwind CSS + TanStack Query + Recharts + Dexie.js + Workbox (`vite-plugin-pwa`).
- **Backend (`backend/`)**: FastAPI + Uvicorn + Pydantic + SQLAlchemy + PostgreSQL.
- **Machine Learning (`ml/`)**: Pandas + NumPy + Scikit-learn (`RandomForestClassifier`).

## 2. Logical Pipeline

1. **Network Monitoring Engine (`frontend/src/services/networkMonitor.ts`)**:
   - Measures real browser RTT, jitter, estimated throughput, and request success/failure rates via `performance.now()`, `PerformanceResourceTiming`, `navigator.onLine`, and `navigator.connection` (when supported).
   - Feeds `live_browser` telemetry to `POST /api/network/telemetry`, kept strictly separate from `simulated` telemetry.
2. **Connectivity Prediction Engine (`ml/predict.py`)**:
   - Extracts time-windowed features (`avg_latency_ms`, `max_latency_ms`, `latency_trend`, `avg_jitter_ms`, `avg_throughput_mbps`, `throughput_trend`, `request_failure_ratio`, `avg_packet_loss_pct`, `recent_degraded_ratio`, `is_online_flag`).
   - Predicts short-term degradation probability (~15s horizon) using `RandomForestClassifier` (`rf-v1.0.0`), with a clearly labelled threshold-baseline fallback.
3. **Adaptive Decision Engine (`backend/app/services/adaptation_engine.py`)**:
   - Evaluates `NORMAL`, `DEGRADING`, `CRITICAL`, and `OFFLINE` modes using both observed connectivity and ML predictions.
   - Enforces recovery cooldowns and step-down hysteresis to avoid rapid oscillation, logging every transition in `adaptation_events`.
4. **Resource Manager & Adaptive Media (`backend/app/services/resource_manager.py`, `frontend/src/services/prefetchManager.ts`)**:
   - Prioritizes critical lesson bundles and quizzes within a configurable storage budget.
   - Switches video segment delivery between `1080p` (480 KB), `720p` (220 KB), and `480p` (96 KB).
5. **Offline Execution & Recovery (`frontend/src/storage/db.ts`, `frontend/src/services/syncEngine.ts`)**:
   - Workbox Service Worker caches app shell and API GETs.
   - Dexie.js (IndexedDB) stores courses, lessons, local progress, and a persistent `syncQueue`.
   - `POST /api/sync` processes queued operations idempotently via `idempotency_key` and protects against stale overwrites via `client_version`.

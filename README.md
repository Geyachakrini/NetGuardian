<div align="center">

<!-- Animated Typing Hero -->
<a href="https://github.com/Geyachakrini/NetGuardian">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=28&duration=3000&pause=1000&color=9DBB5E&center=true&vCenter=true&width=720&lines=NetGuardian+%E2%80%94+WebPulse;Predict+Network+Drops+10%E2%80%9315s+Before+They+Hit;Adaptive+Offline-First+Learning+Platform" alt="NetGuardian Typing Banner" />
</a>

<p align="center">
  <strong>SNH-WD-04: Predictive Network Intelligence &amp; Adaptive Web Platform</strong><br/>
  Anticipate connectivity degradation with browser telemetry + Random Forest ML, and adapt media, APIs, prefetching, and offline sync before users feel a drop.
</p>

<!-- Tech & Project Badges -->
<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=fff" alt="TypeScript" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=fff" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?style=for-the-badge&logo=postgresql&logoColor=fff" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Scikit--Learn-Random_Forest-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=fff" alt="Scikit-Learn" />
  <img src="https://img.shields.io/badge/PWA-Workbox_+_Dexie.js-6B8A3A?style=for-the-badge" alt="PWA Offline-First" />
</p>

<p align="center">
  <a href="#-problem-statement">Problem</a> •
  <a href="#-proposed-solution">Solution</a> •
  <a href="#-key-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-local-setup--how-to-run">Setup</a> •
  <a href="#-impact--feasibility">Impact</a> •
  <a href="#-future-enhancements">Roadmap</a>
</p>

</div>

---

## 🎯 Problem Statement

Modern web applications treat network connectivity as **binary** (`online` vs. `offline` via `navigator.onLine`). In real-world mobile, campus Wi-Fi, and rural networks, connections rarely vanish instantaneously—they **degrade gradually** through rising round-trip latency, inter-packet jitter spikes, bandwidth throttling, and transient packet loss.

By the time a standard app detects a failure:
- Video streams buffer or stall mid-lecture
- In-flight quiz submissions, study notes, and API requests fail or duplicate
- Users lose unsaved progress and face abrupt broken states

---

## 💡 Proposed Solution

**NetGuardian** shifts web applications from **reactive failure recovery** to **proactive, prediction-driven adaptation**, demonstrated through a full-stack, offline-capable online learning platform:

1. **Continuous Browser Telemetry**: Captures latency (RTT), jitter, throughput (Mbps), failure rate, and `PerformanceResourceTiming` metrics in real time.
2. **Short-Horizon ML Forecasting (10–15s)**: A **Random Forest Classifier** evaluates rolling time-windowed features (`mean`, `std`, `trend`, `jitter`) to predict upcoming `DEGRADING` or `CRITICAL` states **10–15 seconds before disconnection**.
3. **4-State Adaptive Decision Engine**: Smoothly transitions between `NORMAL`, `DEGRADING`, `CRITICAL`, and `OFFLINE` with hysteresis/cooldown protection to prevent oscillation.
4. **Proactive Resource & Media Adaptation**:
   - Pre-caches critical lesson bundles and checkpoint quizzes within a configurable storage budget before connectivity drops.
   - Dynamically switches per-lesson narrated lecture videos between **1080p**, **720p**, and **480p** while preserving playback timestamps.
   - Queues user progress, notes, and quiz answers into **IndexedDB (Dexie.js)** with idempotent retry & conflict-safe sync recovery.

---

## ✨ Key Features

| Module | What It Delivers |
| :--- | :--- |
| **Telemetry & Network Monitor** | Live browser probing via `PerformanceResourceTiming` + `/api/network/ping`, rolling window metrics, and real-time Latency / Throughput charts. |
| **Prediction Engine** | Random Forest degradation classifier (`15s` horizon) benchmarked against a threshold baseline with precision, recall, F1, lead time, and feature importance charts. |
| **Adaptive Policy & Resource Manager** | 4-state hysteresis controller (`NORMAL`, `DEGRADING`, `CRITICAL`, `OFFLINE`), priority-ranked smart prefetching within cache budget, and per-lesson adaptive video streaming. |
| **Narrated Per-Lesson Lecture Videos** | Individual H.264 + AAC MP4 lecture videos (with synchronized voice narration + slides) for every lesson across all courses in `1080p`, `720p`, and `480p`. |
| **Multi-Question Lesson Assessments** | Interactive 4-question checkpoint quizzes per lesson with instant grading, explanations, score persistence, and offline queue support. |
| **Offline Center & Sync Manager** | Workbox PWA + Dexie.js IndexedDB local storage for lessons, notes, and idempotent mutation queues with automatic recovery on reconnect. |
| **Network Simulation Lab** | Interactive presets (`Stable`, `Congestion`, `3G Throttle`, `Packet Loss`, `Offline`) and custom sliders to test ML predictions and policy transitions live. |
| **Analytics & UX** | Side-by-side comparison of **Normal vs. NetGuardian Adaptive** performance plus a proximity auto-hiding desktop sidebar with pin/unpin support. |

---

## 🧩 Minimum Viable Product (MVP)

The NetGuardian MVP delivers an end-to-end working loop:
- **Authenticated Learning Workspace** (4 courses, 9 lessons with exact video durations, sticky notes, and multi-question quizzes)
- **Live Telemetry + Random Forest Inference** predicting degradation on a 15-second horizon
- **Automatic Policy Adaptation** (adaptive video bitrate downgrade + priority prefetching + non-critical API deferral)
- **Offline Continuity** (zero lost notes or quiz submissions when disconnected, followed by idempotent sync on recovery)

---

## 🏗 Architecture

```mermaid
flowchart LR
    A[Browser Telemetry & Simulation Lab] --> B[Time-Window Feature Extractor]
    B --> C[Random Forest Predictor 10-15s]
    C --> D{Adaptive Decision Engine}
    D -->|NORMAL| E[1080p Media & Standard Sync]
    D -->|DEGRADING| F[Smart Prefetch + 720p Media]
    D -->|CRITICAL| G[480p Media + Defer Non-Critical APIs]
    D -->|OFFLINE| H[IndexedDB / Workbox + Idempotent Sync Queue]
    E & F & G & H --> I[(FastAPI + PostgreSQL)]
```

<details>
<summary>📐 View Full System Architecture Diagram</summary>
<br/>
<p align="center">
  <img src="docs/screenshots/architecture.png" alt="NetGuardian System Architecture" width="680" />
</p>
</details>

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, TanStack Query, React Router v7, Recharts, Lucide Icons |
| **Offline & PWA** | `vite-plugin-pwa` (Workbox Service Worker), Dexie.js (IndexedDB), Cache Storage API |
| **Backend** | Python 3.13, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, Psycopg 3, PyJWT |
| **Database** | PostgreSQL 18 (with SQLite fallback for isolated test runs) |
| **Machine Learning** | Scikit-learn (Random Forest Classifier), Pandas, NumPy, Joblib |
| **Media Pipeline** | `edge-tts` (voice narration), Pillow (slide rendering), FFmpeg (`imageio-ffmpeg` H.264 + AAC encoding) |
| **Testing** | Pytest + HTTPX (Backend), Vitest + React Testing Library + JSDOM (Frontend) |

---

## 📸 Screenshots

| Launch Experience | Offline Center (IndexedDB & Cache Status) |
| :---: | :---: |
| <img src="docs/screenshots/launch-page.jpg" alt="NetGuardian Launch Page" width="420" /> | <img src="docs/screenshots/offline-center.jpg" alt="NetGuardian Offline Center" width="420" /> |

---

## 🚀 Local Setup & How to Run

### Prerequisites
- **Node.js** `>= 18` & `npm`
- **Python** `>= 3.11`
- **PostgreSQL** running locally (e.g. `localhost:5432`)

### 1. Clone & Configure Environment

```bash
git clone https://github.com/Geyachakrini/NetGuardian.git
cd NetGuardian
cp .env.example .env
```

Update `DATABASE_URL` in `.env` with your PostgreSQL credentials (default: `postgresql+psycopg://postgres:postgres@localhost:5432/netguardian`) and ensure the `netguardian` database exists.

### 2. Run the Backend (FastAPI + ML)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate      # On macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

- API Base & Swagger Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/health`
- Demo Student Credentials: `alex.rivera` / `password123` (or click **Demo Student Login** on `/login`)

### 3. Run the Frontend (React + Vite PWA)

Open a new terminal in the project root:

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173/` in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 4. Run Verification & Tests

```powershell
# Frontend type-check, production PWA build & unit tests
npm --prefix frontend run build
npm --prefix frontend test

# Backend API & ML test suite
cd backend
.\.venv\Scripts\pytest.exe
```

---

## 🌍 Impact & Feasibility

- **Impact**: Improves learning continuity in low-bandwidth, congested, and intermittent connectivity environments (commutes, rural campuses, unstable Wi-Fi) by eliminating mid-lesson stalls and protecting student progress.
- **Technical Feasibility**: Built entirely on standard browser APIs (`PerformanceResourceTiming`, `CacheStorage`, `IndexedDB`, Service Workers), lightweight REST telemetry, and an ultra-fast tabular Random Forest model (~ms inference latency) with zero specialized client hardware required.
- **Scalability**: Stateless FastAPI inference + PostgreSQL persistence allow horizontal scaling, while client-side caching offloads repeated static media and lesson fetches from origin servers.

---

## 🔮 Future Enhancements

- **Edge / In-Browser ONNX Inference**: Run degradation prediction directly inside a Web Worker when completely disconnected from the backend.
- **HLS / DASH Chunked Adaptive Streaming**: Segment-level ABR switching instead of full-file quality switches for instant mid-second bitrate transitions.
- **Multi-User Instructor Studio**: Allow educators to upload custom slide decks and auto-generate narrated multi-bitrate lecture videos from the UI.
- **WebRTC / Peer-Assisted Caching**: Share pre-cached lesson bundles across nearby devices on the same local classroom network.

---

<div align="center">
  Built with 💚 for resilient, network-aware web experiences — <strong>NetGuardian (SNH-WD-04)</strong>
</div>

import { useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Clock,
  Database,
  Film,
  FlaskConical,
  HardDriveDownload,
  Layers,
  RefreshCw,
  Shield,
  Wifi,
  WifiOff,
} from "lucide-react";
import { PulseTopologyBackground } from "../components/PulseTopologyBackground";
import { useAuth } from "../context/AuthContext";

const SIMULATION_BADGES = [
  "Stable Wi-Fi",
  "Slow Network",
  "High Latency",
  "Packet Loss",
  "Intermittent",
  "Complete Disconnection",
  "Network Recovery",
];

export function LaunchPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 25,
    restDelta: 0.001,
  });

  const targetRoute = isAuthenticated ? "/dashboard" : "/login";

  return (
    <div className="relative min-h-screen bg-[#0A0E06] text-slate-100 overflow-x-hidden">
      {/* Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#D4E3AE] via-[#9DBB5E] to-[#6B8A3A] origin-left z-50"
      />

      <PulseTopologyBackground />

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0A0E06]/70 border-b border-[#2E3D1B]/60">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6B8A3A] to-[#3A4A22] flex items-center justify-center shadow-md shadow-[#6B8A3A]/20">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-white">NetGuardian</span>
              <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#6B8A3A]/10 border border-[#6B8A3A]/25 text-[#D4E3AE]">
                SNH-WD-04
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(targetRoute)}
            className="px-4 py-1.5 rounded-lg bg-[#1B2610]/90 hover:bg-[#2E3D1B] border border-[#3A4A22] text-xs font-medium text-[#D4E3AE] transition-colors"
          >
            {isAuthenticated ? "Open Workspace →" : "Sign In →"}
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative z-10 min-h-[calc(100vh-70px)] flex flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="max-w-3xl space-y-7"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1B2610]/85 border border-[#6B8A3A]/30 text-xs text-[#D4E3AE] backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Predictive Network Intelligence &amp; Adaptive Web Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
            Anticipate Network Degradation.{" "}
            <span className="bg-gradient-to-r from-[#D4E3AE] via-[#9DBB5E] to-[#6B8A3A] bg-clip-text text-transparent">
              Adapt Before It Hits.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300/90 max-w-2xl mx-auto leading-relaxed">
            Traditional apps react after the connection breaks. NetGuardian monitors live browser
            telemetry, predicts drops 15 seconds ahead with Random Forest ML, and proactively
            restructures media, prefetching, and offline sync.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate(targetRoute)}
              className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-xl bg-gradient-to-r from-[#9DBB5E] to-[#6B8A3A] text-slate-950 font-semibold text-sm shadow-lg shadow-[#6B8A3A]/25 cursor-pointer"
            >
              <span>Enter NetGuardian</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </motion.button>
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-3 text-xs">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1B2610]/80 border border-[#2E3D1B] text-slate-300">
              <Clock className="w-3.5 h-3.5 text-[#9DBB5E]" />
              <span>15s Prediction Horizon</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1B2610]/80 border border-[#2E3D1B] text-slate-300">
              <BrainCircuit className="w-3.5 h-3.5 text-blue-400" />
              <span>Random Forest ML</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1B2610]/80 border border-[#2E3D1B] text-slate-300">
              <HardDriveDownload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Offline-First Sync</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="mt-14 flex flex-col items-center gap-1 text-[11px] text-slate-400"
        >
          <span>Scroll to explore how NetGuardian works</span>
          <ChevronDown className="w-4 h-4 text-[#9DBB5E]" />
        </motion.div>
      </section>

      {/* SCROLL FEATURE 1: TELEMETRY + 15s ML PREDICTION */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -36 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6B8A3A]/10 border border-[#6B8A3A]/25 text-xs text-[#D4E3AE]">
              <Activity className="w-3.5 h-3.5" />
              <span>01 • Network Monitor &amp; ML Predictor</span>
            </div>
            <h2 className="text-3xl font-bold text-white">
              Continuous Browser Telemetry Meets 15-Second Degradation Forecasting
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Using the Performance API, Resource Timing API, and lightweight backend probes,
              NetGuardian tracks RTT, jitter, throughput, and failure ratios—feeding rolling
              time-windowed trends into a trained <strong className="text-[#D4E3AE]">Random Forest</strong>{" "}
              classifier before connectivity breaks.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-lg bg-[#1B2610]/70 border border-[#2E3D1B]">
                <div className="text-slate-400">Model F1-Score</div>
                <div className="text-lg font-semibold text-[#D4E3AE] mt-0.5">91.6%</div>
              </div>
              <div className="p-3 rounded-lg bg-[#1B2610]/70 border border-[#2E3D1B]">
                <div className="text-slate-400">Avg Prediction Lead</div>
                <div className="text-lg font-semibold text-emerald-300 mt-0.5">13.8 sec</div>
              </div>
            </div>
          </motion.div>

          {/* Animated Signal & Risk Card */}
          <motion.div
            initial={{ opacity: 0, x: 36 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 rounded-2xl bg-[#121A0B]/90 border border-[#2E3D1B] p-6 backdrop-blur-md space-y-5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-[#9DBB5E]" />
                Live Predictive Signal Trace
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
                15s Warning Triggered
              </span>
            </div>

            <svg viewBox="0 0 420 120" className="w-full h-28 overflow-visible">
              <motion.path
                d="M 0 85 Q 40 82, 80 86 T 160 76 T 230 42 T 310 24 T 420 18"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.5"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.8, ease: "easeInOut" }}
              />
              <motion.path
                d="M 0 95 Q 50 92, 100 94 T 210 88 T 315 74 T 420 68"
                fill="none"
                stroke="#9DBB5E"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.8, delay: 0.25, ease: "easeInOut" }}
              />
            </svg>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Estimated Degradation Probability</span>
                <span className="font-mono text-amber-300">78% (HIGH RISK)</span>
              </div>
              <div className="h-2 rounded-full bg-[#2E3D1B] overflow-hidden">
                <motion.div
                  initial={{ width: "12%" }}
                  whileInView={{ width: "78%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.3, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 rounded-full"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SCROLL FEATURE 2: SMART PREFETCH & ADAPTIVE MEDIA */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Animated Prefetch + Bitrate Visual */}
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 order-2 lg:order-1 rounded-2xl bg-[#121A0B]/90 border border-[#2E3D1B] p-6 backdrop-blur-md space-y-5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white flex items-center gap-2">
                <Film className="w-4 h-4 text-[#9DBB5E]" />
                Adaptive Bitrate &amp; Priority Prefetch
              </span>
              <span className="text-[#D4E3AE] font-mono">1080p → 480p</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              {[
                { q: "1080p", kb: "480 KB", active: false },
                { q: "720p", kb: "220 KB", active: false },
                { q: "480p", kb: "96 KB", active: true },
              ].map((tier, idx) => (
                <motion.div
                  key={tier.q}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.15, duration: 0.4 }}
                  className={`p-3 rounded-xl border ${
                    tier.active
                      ? "bg-[#6B8A3A]/15 border-[#6B8A3A]/40 text-[#D4E3AE]"
                      : "bg-[#0A0E06]/70 border-[#2E3D1B] text-slate-400"
                  }`}
                >
                  <div className="font-semibold">{tier.q}</div>
                  <div className="text-[11px] mt-0.5">{tier.kb}</div>
                </motion.div>
              ))}
            </div>

            <div className="space-y-2 text-xs">
              {[
                { label: "Lesson 2 Bundle (Critical)", size: "680 KB" },
                { label: "Checkpoint Quiz Pack (High)", size: "120 KB" },
              ].map((asset, idx) => (
                <motion.div
                  key={asset.label}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.25 + idx * 0.2, duration: 0.45 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#0A0E06]/80 border border-[#2E3D1B]"
                >
                  <span className="flex items-center gap-2 text-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {asset.label}
                  </span>
                  <span className="font-mono text-emerald-300">{asset.size} Cached</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 36 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 order-1 lg:order-2 space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-xs text-blue-300">
              <Layers className="w-3.5 h-3.5" />
              <span>02 • Adaptive Policy, Smart Prefetch &amp; Media</span>
            </div>
            <h2 className="text-3xl font-bold text-white">
              Proactive Resource Caching &amp; Hysteresis-Protected Media
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              When degradation is predicted, NetGuardian&apos;s four-state Policy Engine (
              <code className="text-[#D4E3AE]">NORMAL → DEGRADING → CRITICAL → OFFLINE</code>)
              prefetches upcoming lessons and quizzes within storage budgets, steps down video streams
              to 480p without oscillation, and defers low-priority API calls.
            </p>
          </motion.div>
        </div>
      </section>

      {/* SCROLL FEATURE 3: OFFLINE LEARNING, SYNC QUEUE & RECOVERY */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -36 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>03 • Offline-First Learning &amp; Idempotent Sync</span>
            </div>
            <h2 className="text-3xl font-bold text-white">
              Zero Lost Notes or Quiz Progress — Even During Total Disconnection
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Powered by a Workbox Service Worker and Dexie.js IndexedDB, students keep studying
              offline. Every note and quiz edit is queued with a unique{" "}
              <strong className="text-emerald-300">idempotency key</strong> and optimistic{" "}
              <strong className="text-emerald-300">version check</strong>, then automatically
              synchronized to PostgreSQL when connectivity returns.
            </p>
          </motion.div>

          {/* Animated Sync Pipeline Card */}
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 rounded-2xl bg-[#121A0B]/90 border border-[#2E3D1B] p-6 backdrop-blur-md space-y-4"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <WifiOff className="w-3.5 h-3.5" />
                Offline Capture
              </span>
              <motion.div
                animate={{ x: [0, 12, 0] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className="text-[#9DBB5E] font-mono"
              >
                ──▶ idem-key ──▶
              </motion.div>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <Wifi className="w-3.5 h-3.5" />
                PostgreSQL Sync
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs pt-2">
              <div className="p-3.5 rounded-xl bg-[#0A0E06] border border-[#2E3D1B]">
                <HardDriveDownload className="w-5 h-5 text-[#9DBB5E] mx-auto mb-1.5" />
                <div className="font-medium text-white">IndexedDB</div>
                <div className="text-[11px] text-slate-400">Dexie Vault</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0A0E06] border border-[#2E3D1B]">
                <RefreshCw className="w-5 h-5 text-amber-400 mx-auto mb-1.5" />
                <div className="font-medium text-white">Sync Queue</div>
                <div className="text-[11px] text-slate-400">Zero Duplicates</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0A0E06] border border-[#2E3D1B]">
                <Database className="w-5 h-5 text-emerald-400 mx-auto mb-1.5" />
                <div className="font-medium text-white">PostgreSQL</div>
                <div className="text-[11px] text-slate-400">Version Safe</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SCROLL FEATURE 4: SIMULATION LAB & ANALYTICS */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="rounded-2xl bg-gradient-to-br from-slate-900/90 to-[#121A0B]/95 border border-[#2E3D1B] p-8 backdrop-blur-md space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 mb-3">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>04 • Interactive Simulation Lab &amp; Measured Analytics</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Stress-Test 7 Network Scenarios &amp; Benchmark Real Gains
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2 rounded-lg self-start">
              <BarChart3 className="w-4 h-4" />
              <span>0 Failed Requests vs. 6 in Normal Mode</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {SIMULATION_BADGES.map((label, idx) => (
              <motion.span
                key={label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06, duration: 0.35 }}
                className="px-3.5 py-1.5 rounded-lg bg-[#0A0E06] border border-[#2E3D1B] text-xs text-slate-300"
              >
                {label}
              </motion.span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* FINAL CTA */}
      <section className="relative z-10 max-w-4xl mx-auto px-6 py-24 text-center space-y-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="space-y-5"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Ready to Experience Predictive Web Resilience?
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Sign in with your student account or use the 1-click Demo Student Login to explore the
            live monitor, ML predictor, offline learning workspace, and simulation lab.
          </p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(targetRoute)}
            className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-[#9DBB5E] to-[#6B8A3A] text-slate-950 font-semibold text-sm shadow-lg shadow-[#6B8A3A]/25 cursor-pointer"
          >
            <span>Enter NetGuardian</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </motion.button>
        </motion.div>
      </section>
    </div>
  );
}

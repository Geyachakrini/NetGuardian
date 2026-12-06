import { useState } from "react";
import { Settings, Trash2 } from "lucide-react";
import { useNetwork } from "../context/NetworkContext";
import { clearPrefetchCache } from "../services/prefetchManager";
import { readNetGuardianSettings, writeNetGuardianSettings } from "../services/settingsStore";

export function SettingsPage() {
  const { isMonitoring, setIsMonitoring, runPrefetchNow } = useNetwork();
  const initial = readNetGuardianSettings();
  const [horizonSeconds, setHorizonSeconds] = useState(initial.horizonSeconds);
  const [cooldownSeconds, setCooldownSeconds] = useState(initial.cooldownSeconds);
  const [budgetKb, setBudgetKb] = useState(initial.budgetKb);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSave = () => {
    writeNetGuardianSettings({ horizonSeconds, cooldownSeconds, budgetKb });
    setSavedMsg("Settings applied & saved");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure telemetry collection, prediction horizon, hysteresis cooldown, and local storage limits.
        </p>
      </div>

      <div className="rounded-xl bg-[#0b1120] border border-slate-800/80 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-white">Continuous Browser Monitoring</div>
            <div className="text-xs text-slate-400">
              Probe backend latency and Resource Timing every 4 seconds
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsMonitoring(!isMonitoring)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              isMonitoring
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {isMonitoring ? "Enabled" : "Paused"}
          </button>
        </div>

        <label className="block text-xs space-y-1.5 pt-2 border-t border-slate-800">
          <div className="flex justify-between text-slate-300">
            <span>Prediction Horizon</span>
            <span className="font-mono text-cyan-300">{horizonSeconds}s</span>
          </div>
          <input
            type="range"
            min={10}
            max={25}
            step={5}
            value={horizonSeconds}
            onChange={(e) => setHorizonSeconds(Number(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </label>

        <label className="block text-xs space-y-1.5">
          <div className="flex justify-between text-slate-300">
            <span>Recovery Hysteresis Cooldown</span>
            <span className="font-mono text-cyan-300">{cooldownSeconds}s</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={4}
            value={cooldownSeconds}
            onChange={(e) => setCooldownSeconds(Number(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </label>

        <label className="block text-xs space-y-1.5">
          <div className="flex justify-between text-slate-300">
            <span>Prefetch Storage Budget</span>
            <span className="font-mono text-cyan-300">{budgetKb} KB</span>
          </div>
          <input
            type="range"
            min={1000}
            max={10000}
            step={500}
            value={budgetKb}
            onChange={(e) => setBudgetKb(Number(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </label>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              void clearPrefetchCache().then(() => runPrefetchNow("NORMAL"));
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-rose-300"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Prefetch Cache
          </button>

          <div className="flex items-center gap-3">
            {savedMsg && <span className="text-xs text-emerald-400">{savedMsg}</span>}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold"
            >
              <Settings className="w-3.5 h-3.5" />
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

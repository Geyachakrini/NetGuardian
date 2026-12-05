import { useEffect, useState } from "react";
import { Film, Pause, Play, Radio } from "lucide-react";
import { useNetwork } from "../context/NetworkContext";
import type { MediaQuality } from "../types";

interface MediaSegmentResponse {
  quality: MediaQuality;
  width: number;
  height: number;
  bitrate_kbps: number;
  label: string;
  duration_seconds: number;
  chapters: Array<{ t: number; title: string }>;
}

const QUALITIES: MediaQuality[] = ["1080p", "720p", "480p"];

export function AdaptiveMediaPlayer({ lessonTitle }: { lessonTitle: string }) {
  const { adaptationPolicy } = useNetwork();
  const recommendedQuality: MediaQuality = adaptationPolicy?.media_quality ?? "1080p";

  const [autoMode, setAutoMode] = useState(true);
  const [manualQuality, setManualQuality] = useState<MediaQuality>("1080p");
  const activeQuality: MediaQuality = autoMode ? recommendedQuality : manualQuality;

  const [segmentMeta, setSegmentMeta] = useState<MediaSegmentResponse | null>(null);
  const [transferredKb, setTransferredKb] = useState<number>(0);
  const [fetchMs, setFetchMs] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    let active = true;
    const start = performance.now();
    fetch(`/api/resources/media/${activeQuality}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Media fetch failed");
        const text = await res.text();
        const end = performance.now();
        const parsed = JSON.parse(text) as MediaSegmentResponse;
        if (active) {
          setSegmentMeta(parsed);
          setTransferredKb(Math.round(text.length / 1024));
          setFetchMs(Math.round(end - start));
        }
      })
      .catch(() => {
        // Retain cached metadata if offline
      });
    return () => {
      active = false;
    };
  }, [activeQuality]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => (prev >= 30 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentChapter =
    segmentMeta?.chapters
      .slice()
      .reverse()
      .find((c) => elapsedSec >= c.t)?.title ?? "Lecture Stream Ready";

  return (
    <div className="rounded-xl bg-[#0b1120] border border-slate-800/80 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Film className="w-4 h-4 text-cyan-400" />
          <span>Adaptive Lecture Video</span>
          <span className="text-xs font-normal text-slate-400">• {lessonTitle}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAutoMode(!autoMode)}
            className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
              autoMode
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-300"
                : "bg-slate-900 border-slate-700 text-slate-400"
            }`}
          >
            {autoMode ? "Auto Adaptive" : "Manual"}
          </button>
          <div className="flex rounded-md overflow-hidden border border-slate-800">
            {QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setAutoMode(false);
                  setManualQuality(q);
                }}
                className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeQuality === q
                    ? "bg-cyan-500 text-slate-950 font-semibold"
                    : "bg-slate-950 text-slate-400 hover:text-white"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Video Viewport */}
      <div className="relative bg-gradient-to-br from-[#060a12] via-[#0b1526] to-[#08101c] p-6 flex flex-col justify-between min-h-[190px]">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-cyan-300 font-mono">
            <Radio className="w-3 h-3" />
            {segmentMeta ? `${segmentMeta.width}×${segmentMeta.height}` : activeQuality} •{" "}
            {segmentMeta ? `${segmentMeta.bitrate_kbps} kbps` : "loading"}
          </span>
          <span className="text-slate-400 font-mono">
            Segment: {transferredKb} KB ({fetchMs} ms)
          </span>
        </div>

        <div className="my-4 text-center">
          <div className="text-xs uppercase tracking-widest text-cyan-400/90 font-semibold">
            {segmentMeta?.label ?? `${activeQuality} Stream`}
          </div>
          <div className="text-base font-medium text-white mt-1">{currentChapter}</div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors"
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-300"
              style={{ width: `${(elapsedSec / 30) * 100}%` }}
            />
          </div>
          <span className="text-xs font-mono text-slate-400">
            0:{elapsedSec.toString().padStart(2, "0")} / 0:30
          </span>
        </div>
      </div>
    </div>
  );
}

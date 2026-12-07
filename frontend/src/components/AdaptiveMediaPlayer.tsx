import { useEffect, useRef, useState } from "react";
import { Film, Radio } from "lucide-react";
import { useNetwork } from "../context/NetworkContext";
import type { MediaQuality } from "../types";

const QUALITIES: MediaQuality[] = ["1080p", "720p", "480p"];

const QUALITY_INFO: Record<MediaQuality, { resolution: string; bitrate: string }> = {
  "1080p": { resolution: "1920×1080", bitrate: "1400 kbps" },
  "720p": { resolution: "1280×720", bitrate: "650 kbps" },
  "480p": { resolution: "854×480", bitrate: "280 kbps" },
};

export function AdaptiveMediaPlayer({
  lessonTitle,
  lessonId,
  courseId = 1,
}: {
  lessonTitle: string;
  lessonId?: number;
  courseId?: number;
}) {
  const { adaptationPolicy } = useNetwork();
  const recommendedQuality: MediaQuality = adaptationPolicy?.media_quality ?? "1080p";

  const [autoMode, setAutoMode] = useState(true);
  const [manualQuality, setManualQuality] = useState<MediaQuality>("1080p");
  const activeQuality: MediaQuality = autoMode ? recommendedQuality : manualQuality;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resumeStateRef = useRef<{ time: number; shouldPlay: boolean } | null>(null);
  const prevQualityRef = useRef<MediaQuality>(activeQuality);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || prevQualityRef.current === activeQuality) return;

    // Preserve playback timestamp and playing state across adaptive quality switches
    resumeStateRef.current = {
      time: video.currentTime || 0,
      shouldPlay: !video.paused,
    };
    prevQualityRef.current = activeQuality;
  }, [activeQuality]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    const saved = resumeStateRef.current;
    if (!video || !saved) return;
    if (saved.time > 0 && Number.isFinite(saved.time)) {
      video.currentTime = saved.time;
    }
    if (saved.shouldPlay) {
      void video.play().catch(() => {});
    }
    resumeStateRef.current = null;
  };

  const info = QUALITY_INFO[activeQuality];

  return (
    <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#2E3D1B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Film className="w-4 h-4 text-[#9DBB5E]" />
          <span>Adaptive Lecture Video (Audio + Slides)</span>
          <span className="text-xs font-normal text-slate-400">• {lessonTitle}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1B2610] border border-[#3A4A22] text-[#D4E3AE] font-mono">
            <Radio className="w-3 h-3" />
            {info.resolution} • {info.bitrate}
          </span>
          <button
            type="button"
            onClick={() => setAutoMode(!autoMode)}
            className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
              autoMode
                ? "bg-[#6B8A3A]/15 border-[#6B8A3A]/40 text-[#D4E3AE]"
                : "bg-[#1B2610] border-[#3A4A22] text-slate-400"
            }`}
          >
            {autoMode ? "Auto Adaptive" : "Manual"}
          </button>
          <div className="flex rounded-md overflow-hidden border border-[#2E3D1B]">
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
                    ? "bg-[#6B8A3A] text-slate-950 font-semibold"
                    : "bg-[#0A0E06] text-slate-400 hover:text-white"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#0A0E06]">
        <video
          ref={videoRef}
          src={`/api/resources/media/${activeQuality}?${lessonId ? `lesson_id=${lessonId}&` : ""}course_id=${courseId}&v=4`}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          className="w-full aspect-video max-h-[380px] object-contain"
        />
      </div>
    </div>
  );
}

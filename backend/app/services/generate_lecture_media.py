"""
Generates 5+ minute NotebookLM-style narrated H.264 + AAC MP4 lecture videos in 1080p, 720p, and 480p
for every individual lesson (sub-course) across all NetGuardian courses.
"""

import asyncio
import re
import subprocess
from pathlib import Path
from typing import Dict, List, Tuple
import edge_tts
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

MEDIA_DIR = Path(__file__).resolve().parents[2] / "static" / "media"

ModuleItem = Tuple[str, str, List[str], str, str]

# Metadata for all 9 seeded lessons (sub-courses): (course_id, lesson_title, focus_points)
LESSON_SPECS: Dict[int, Tuple[int, str, List[str]]] = {
    1: (
        1,
        "Anatomy of Network Degradation",
        [
            "Why binary navigator.onLine checks miss gradual congestion",
            "How RTT latency spikes and inter-packet jitter precede outages",
            "Measuring request failure ratios and throughput drops in real time",
            "Case study: spotting a 4G-to-Wi-Fi handoff 15 seconds early",
        ],
    ),
    2: (
        1,
        "Proactive Prefetching & Cache Budgets",
        [
            "Using the 10–15 second prediction window before a drop hits",
            "Priority tiers: Critical lessons & quizzes before optional media",
            "Enforcing browser storage budgets and TTL cache expiration",
            "Avoiding mobile data waste on metered connections",
        ],
    ),
    3: (
        1,
        "Idempotent Sync Queues & Conflict Resolution",
        [
            "Persisting offline mutations in Dexie.js IndexedDB across restarts",
            "Preventing duplicate writes on flaky retries with idempotency keys",
            "Optimistic version checks to protect newer server progress",
            "Automatic foreground recovery when connectivity returns",
        ],
    ),
    4: (
        2,
        "Browser Telemetry with Performance & Resource Timing APIs",
        [
            "Why navigator.connection alone is insufficient across browsers",
            "Inspecting transferSize and duration via PerformanceResourceTiming",
            "Combining passive resource timings with lightweight ping probes",
            "Separating live browser telemetry from simulated lab traces",
        ],
    ),
    5: (
        2,
        "Adaptive Media Bitrate Switching with Hysteresis",
        [
            "Serving genuine 1080p, 720p, and 480p MP4 streams",
            "Preserving exact playback timestamps across quality changes",
            "Asymmetric transitions: fast downgrade, cooldown-gated upgrade",
            "Preventing rapid oscillation on borderline connections",
        ],
    ),
    6: (
        3,
        "Time-Windowed Feature Engineering Without Leakage",
        [
            "Computing rolling latency slopes and throughput trends",
            "Why random row splitting leaks future network state",
            "Chronological session-based train/test splitting",
            "Combining level, peak, and rate-of-change telemetry features",
        ],
    ),
    7: (
        3,
        "Evaluating Classifiers with Lead Time & FPR",
        [
            "Precision, Recall, F1-Score, and Confusion Matrix analysis",
            "Controlling False-Positive Rate with noisy-but-safe sessions",
            "Measuring average Prediction Lead Time (13.8s vs. 4.0s baseline)",
            "Graceful fallback to threshold baselines when model.pkl is absent",
        ],
    ),
    8: (
        4,
        "Workbox Service Worker Routing Strategies",
        [
            "Precaching versioned JS/CSS app shell bundles for offline boot",
            "NetworkFirst with 4-second timeout for dynamic course & lesson APIs",
            "StaleWhileRevalidate trade-offs for non-critical metadata",
            "Verifying offline Service Worker behavior in Chrome DevTools",
        ],
    ),
    9: (
        4,
        "Payload Compression & Storage Quotas",
        [
            "Enabling FastAPI GZipMiddleware for responses >= 500 bytes",
            "Measuring wire-size savings on JSON lessons and analytics",
            "Tracking browser StorageManager estimates in Offline Center",
            "Enforcing TTL eviction so local caches stay lean",
        ],
    ),
}


def _build_lesson_modules(lesson_id: int) -> List[ModuleItem]:
    course_id, title, points = LESSON_SPECS[lesson_id]
    p1, p2, p3, p4 = points
    return [
        (
            f"{title} — Introduction",
            f"Course {course_id} • Lesson Overview & Motivation",
            [f"• {p1}", f"• {p2}", "• Why proactive adaptation beats reactive retries"],
            "en-US-AndrewNeural",
            (
                f"Welcome to this dedicated lecture on {title}. In modern web applications, "
                f"user experience is often fragile when network conditions fluctuate. Today we are "
                f"focusing specifically on {p1.lower()}, and {p2.lower()}. Instead of waiting for "
                f"an HTTP request to fail and showing an error spinner, NetGuardian anticipates "
                f"these shifts early so the learning interface stays responsive and uninterrupted."
            ),
        ),
        (
            f"Core Mechanics: {p1}",
            "Deep dive into browser signals and architectural constraints",
            [f"• {p1}", "• Real-time telemetry vs. coarse OS indicators", "• Avoiding single-sample false alarms"],
            "en-US-AvaNeural",
            (
                f"Let us unpack the first key concept: {p1}. In real-world mobile and campus Wi-Fi "
                f"environments, connectivity rarely switches off like a light switch. Instead, subtle "
                f"signals appear seconds earlier. By observing rolling windows rather than isolated "
                f"requests, we separate harmless transient hiccups from genuine impending degradation "
                f"and give the application time to prepare."
            ),
        ),
        (
            f"Engineering Pattern: {p2}",
            "How NetGuardian implements this inside the pipeline",
            [f"• {p2}", "• Modular separation of monitor, predictor, and policy", "• Persisted in PostgreSQL & IndexedDB"],
            "en-US-AndrewNeural",
            (
                f"That leads directly into {p2}. Inside NetGuardian's modular architecture, this "
                f"responsibility is cleanly isolated so it can be tested, benchmarked, and reused "
                f"across different web applications beyond online learning. Whether we are tracking "
                f"resource timings, computing slope features, or managing cache priorities, every step "
                f"is logged and observable in real time."
            ),
        ),
        (
            f"Reliability & Edge Cases: {p3}",
            "Preventing oscillations, duplicates, and storage bloat",
            [f"• {p3}", "• Safe fallbacks when browser APIs are unavailable", "• Deterministic behavior under stress"],
            "en-US-AvaNeural",
            (
                f"Of course, building the happy path is only half the engineering challenge. We also "
                f"have to handle {p3.lower()}. In production, networks bounce around thresholds, users "
                f"refresh tabs mid-sync, and different browsers expose different APIs. By designing "
                f"with hysteresis, idempotency, and strict resource budgets, NetGuardian remains "
                f"predictable even under harsh network conditions."
            ),
        ),
        (
            f"Applied Walkthrough: {p4}",
            "Seeing this lesson in action inside NetGuardian",
            [f"• {p4}", "• Live verification in Network Simulation Lab", "• Measured gains in Analytics dashboard"],
            "en-US-AndrewNeural",
            (
                f"Let us connect this to what you can observe directly in the NetGuardian interface: "
                f"{p4}. When you open the Network Simulation Lab and trigger High Latency, Packet Loss, "
                f"or Complete Disconnection, you can watch these exact mechanisms respond in real time—"
                f"updating the Network Monitor, Prediction Engine, Resource Manager, and Sync Queue."
            ),
        ),
        (
            f"Q&A: Common Pitfalls in {title}",
            "What goes wrong when teams skip predictive design",
            [
                "• Treating local loopback (127.0.0.1) the same as remote Wi-Fi",
                "• Blindly prefetching heavy 1080p video on slow links",
                "• Overwriting newer server state after offline reconnection",
            ],
            "en-US-AvaNeural",
            (
                f"Before we wrap up {title}, let us review three common pitfalls engineers run into. "
                f"First, testing offline behavior without DevTools throttling or a simulation lab can hide "
                f"real latency issues. Second, prefetching indiscriminately hurts the very users on slow "
                f"connections who need help most. Third, replaying offline edits without version checks "
                f"and idempotency keys risks silent data corruption. NetGuardian guards against all three."
            ),
        ),
        (
            f"Summary & Checkpoint Prep — {title}",
            "Key takeaways before attempting the lesson quiz",
            [f"• {p1}", f"• {p2}", f"• {p3}"],
            "en-US-AndrewNeural",
            (
                f"To summarize this lesson on {title}: remember how {p1.lower()}, {p2.lower()}, "
                f"and {p3.lower()} work together to keep learners productive regardless of connection "
                f"quality. Take a moment to jot down your own observations in the Lesson Notes editor "
                f"below, and complete the checkpoint quiz to mark this lesson complete."
            ),
        ),
    ]


def _get_audio_duration(ffmpeg_exe: str, audio_path: Path) -> float:
    proc = subprocess.run(
        [ffmpeg_exe, "-i", str(audio_path)],
        capture_output=True,
        text=True,
    )
    match = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", proc.stderr)
    if not match:
        return 42.0
    h, m, s = int(match.group(1)), int(match.group(2)), float(match.group(3))
    return h * 3600 + m * 60 + s


async def _synthesize_part(script: str, voice: str, out_path: Path) -> None:
    communicate = edge_tts.Communicate(script, voice)
    await communicate.save(str(out_path))


async def _synthesize_lesson_audio(
    ffmpeg_exe: str, lesson_id: int, modules: List[ModuleItem]
) -> tuple[Path, List[float]]:
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    part_paths = [MEDIA_DIR / f"_l{lesson_id}_part_{idx}.mp3" for idx in range(len(modules))]

    await asyncio.gather(
        *[
            _synthesize_part(script, voice, part_paths[idx])
            for idx, (_, _, _, voice, script) in enumerate(modules)
        ]
    )

    durations = [_get_audio_duration(ffmpeg_exe, p) for p in part_paths]

    concat_list = MEDIA_DIR / f"_l{lesson_id}_concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{p.name}'" for p in part_paths),
        encoding="utf-8",
    )
    merged_mp3 = MEDIA_DIR / f"_l{lesson_id}_merged.mp3"
    subprocess.run(
        [
            ffmpeg_exe,
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-c",
            "copy",
            str(merged_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return merged_mp3, durations


def _render_slide_png(
    lesson_id: int,
    module: ModuleItem,
    slide_idx: int,
    total_slides: int,
    total_duration: float,
    width: int,
    height: int,
    out_png: Path,
) -> None:
    title, subtitle, bullets, voice, _ = module
    speaker = "Host A (Andrew)" if "Andrew" in voice else "Host B (Ava)"

    img = Image.new("RGB", (width, height), (10, 14, 6))
    draw = ImageDraw.Draw(img)

    pad = int(width * 0.06)
    draw.rounded_rectangle(
        [pad, pad, width - pad, height - pad],
        radius=20,
        fill=(18, 26, 11),
        outline=(46, 61, 27),
        width=2,
    )

    try:
        font_lg = ImageFont.truetype("arial.ttf", max(22, int(height * 0.048)))
        font_md = ImageFont.truetype("arial.ttf", max(15, int(height * 0.030)))
        font_sm = ImageFont.truetype("arial.ttf", max(13, int(height * 0.024)))
    except OSError:
        font_lg = ImageFont.load_default()
        font_md = ImageFont.load_default()
        font_sm = ImageFont.load_default()

    tot_m, tot_s = divmod(int(total_duration), 60)
    draw.text(
        (pad + 36, pad + 28),
        f"LESSON #{lesson_id}  •  {speaker}  •  {width}x{height}  •  Slide {slide_idx + 1}/{total_slides} ({tot_m:02d}:{tot_s:02d})",
        fill=(157, 187, 94),
        font=font_sm,
    )

    draw.text((pad + 36, pad + int(height * 0.14)), title, fill=(212, 227, 174), font=font_lg)
    draw.text((pad + 36, pad + int(height * 0.23)), subtitle, fill=(160, 178, 130), font=font_md)

    y_cursor = pad + int(height * 0.36)
    for bullet in bullets:
        draw.text((pad + 44, y_cursor), bullet, fill=(230, 238, 214), font=font_md)
        y_cursor += int(height * 0.095)

    bar_left = pad + 36
    bar_right = width - pad - 36
    bar_y = height - pad - 36
    draw.rectangle([bar_left, bar_y, bar_right, bar_y + 8], fill=(27, 38, 16))
    progress_x = bar_left + int((bar_right - bar_left) * ((slide_idx + 1) / total_slides))
    draw.rectangle([bar_left, bar_y, progress_x, bar_y + 8], fill=(107, 138, 58))

    img.save(out_png)


def generate_lesson_videos(lesson_id: int) -> None:
    modules = _build_lesson_modules(lesson_id)
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    merged_mp3, durations = asyncio.run(_synthesize_lesson_audio(ffmpeg_exe, lesson_id, modules))
    total_duration = sum(durations)

    profiles = [
        ("480p", 854, 480, "200k", "96k"),
        ("720p", 1280, 720, "450k", "128k"),
        ("1080p", 1920, 1080, "950k", "160k"),
    ]

    for quality, width, height, v_bitrate, a_bitrate in profiles:
        slide_entries = []
        for idx, mod in enumerate(modules):
            slide_png = MEDIA_DIR / f"_l{lesson_id}_{quality}_slide_{idx}.png"
            _render_slide_png(lesson_id, mod, idx, len(modules), total_duration, width, height, slide_png)
            slide_entries.append(f"file '{slide_png.name}'\nduration {durations[idx]:.3f}")
        last_png = MEDIA_DIR / f"_l{lesson_id}_{quality}_slide_{len(modules) - 1}.png"
        slide_entries.append(f"file '{last_png.name}'")

        slides_txt = MEDIA_DIR / f"_l{lesson_id}_{quality}_slides.txt"
        slides_txt.write_text("\n".join(slide_entries), encoding="utf-8")

        out_path = MEDIA_DIR / f"lesson_{lesson_id}_{quality}.mp4"
        subprocess.run(
            [
                ffmpeg_exe,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(slides_txt),
                "-i",
                str(merged_mp3),
                "-vf",
                "fps=1,format=yuv420p",
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-b:v",
                v_bitrate,
                "-c:a",
                "aac",
                "-b:a",
                a_bitrate,
                "-shortest",
                "-movflags",
                "+faststart",
                str(out_path),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        print(f"Generated {out_path.name}: {out_path.stat().st_size // 1024} KB ({total_duration:.1f}s)")

    for tmp in MEDIA_DIR.glob(f"_l{lesson_id}_*"):
        tmp.unlink(missing_ok=True)


def generate_all_qualities() -> None:
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    for lid in sorted(LESSON_SPECS.keys()):
        if all((MEDIA_DIR / f"lesson_{lid}_{q}.mp4").exists() for q in ("480p", "720p", "1080p")):
            print(f"Lesson {lid} videos already exist, skipping.")
            continue
        generate_lesson_videos(lid)


if __name__ == "__main__":
    generate_all_qualities()

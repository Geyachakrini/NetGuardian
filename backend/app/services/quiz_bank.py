from typing import Dict, List


def get_quiz_questions_for_lesson(
    lesson_id: int,
    primary_question: str,
    primary_options: List[str],
    primary_correct_index: int,
) -> List[Dict[str, object]]:
    """
    Return a 4-question assessment with explanations for each lesson,
    keeping the lesson's primary question first for backward compatibility.
    """
    extra_by_lesson: Dict[int, List[Dict[str, object]]] = {
        1: [
            {
                "question": "Why are binary navigator.onLine checks insufficient for modern web apps?",
                "options": [
                    "They only work on mobile Safari",
                    "They miss gradual latency and jitter spikes before disconnection",
                    "They automatically clear IndexedDB",
                    "They disable Service Workers",
                ],
                "correct_index": 1,
                "explanation": "Networks usually degrade over 10–15 seconds (rising RTT and jitter) before navigator.onLine flips to false.",
            },
            {
                "question": "What does rising inter-packet jitter typically indicate?",
                "options": [
                    "Queue buildup and congestion along the network path",
                    "Faster SSD read speeds",
                    "Higher screen refresh rate",
                    "Reduced JSON payload size",
                ],
                "correct_index": 0,
                "explanation": "High variance between consecutive probe latencies is an early indicator of bufferbloat and congestion.",
            },
            {
                "question": "Which browser API helps measure actual transferred bytes and request duration?",
                "options": [
                    "Clipboard API",
                    "PerformanceResourceTiming API",
                    "WebGL2 API",
                    "Gamepad API",
                ],
                "correct_index": 1,
                "explanation": "PerformanceResourceTiming exposes transferSize and duration for real network requests.",
            },
        ],
        2: [
            {
                "question": "Why should a smart prefetcher enforce a storage budget and TTL?",
                "options": [
                    "To prevent exhausting browser quotas with stale assets",
                    "To force 4K video downloads on 2G",
                    "To disable browser caching",
                    "To increase server CPU load",
                ],
                "correct_index": 0,
                "explanation": "Bounded budgets and TTL expiration keep IndexedDB/Cache Storage lean and fresh.",
            },
            {
                "question": "Which asset priority tier should be prefetched first during DEGRADING mode?",
                "options": [
                    "Optional promotional banners",
                    "Critical lesson bundles and checkpoint quizzes",
                    "Unrelated archived courses",
                    "High-bitrate background videos",
                ],
                "correct_index": 1,
                "explanation": "Critical lesson text and quizzes ensure uninterrupted study even if connectivity drops.",
            },
            {
                "question": "What happens to resources already present and valid in the local cache?",
                "options": [
                    "They are re-downloaded on every probe",
                    "They are skipped to save bandwidth",
                    "They are deleted immediately",
                    "They trigger a 409 conflict",
                ],
                "correct_index": 1,
                "explanation": "Skipping already-cached resources avoids redundant transfers on constrained links.",
            },
        ],
        3: [
            {
                "question": "How does NetGuardian prevent stale offline edits from overwriting newer server data?",
                "options": [
                    "By deleting server records on reconnect",
                    "By checking optimistic client_version against server version",
                    "By disabling offline editing",
                    "By storing notes in URL query strings",
                ],
                "correct_index": 1,
                "explanation": "Optimistic version checks reject stale updates (409 / conflict) instead of blindly overwriting newer state.",
            },
            {
                "question": "Where are pending sync operations persisted so they survive browser restarts?",
                "options": [
                    "In a JavaScript array in RAM",
                    "In Dexie.js IndexedDB (syncQueue table)",
                    "In CSS custom properties",
                    "In session cookies only",
                ],
                "correct_index": 1,
                "explanation": "IndexedDB persists across page reloads, tab closes, and browser restarts.",
            },
            {
                "question": "What fallback does NetGuardian use when Background Sync is unavailable?",
                "options": [
                    "Automatic foreground recovery on online reconnection",
                    "Manual SQL export",
                    "Disabling quizzes offline",
                    "Polling every 1 millisecond",
                ],
                "correct_index": 0,
                "explanation": "Listening to the browser online event and NetworkContext recovery triggers foreground replay.",
            },
        ],
        4: [
            {
                "question": "What fallback does NetGuardian use if PerformanceResourceTiming lacks transferSize?",
                "options": [
                    "It crashes with TypeError",
                    "It measures serialized response size and probe duration",
                    "It hardcodes 100 Mbps",
                    "It blocks the UI thread",
                ],
                "correct_index": 1,
                "explanation": "Measuring Blob size over probe duration provides a reliable fallback when ResourceTiming headers are restricted.",
            },
            {
                "question": "Why does NetGuardian separate live_browser and simulated telemetry in PostgreSQL?",
                "options": [
                    "To prevent simulated stress tests from corrupting real network analytics",
                    "Because PostgreSQL cannot store booleans",
                    "To double the database size",
                    "To hide simulated runs from the UI",
                ],
                "correct_index": 0,
                "explanation": "Keeping is_simulated separate ensures real-world measurements and lab simulations are never mixed.",
            },
            {
                "question": "How many recent probes does BrowserNetworkMonitor keep in its rolling window?",
                "options": [
                    "1 probe",
                    "15 probes",
                    "10,000 probes",
                    "0 probes",
                ],
                "correct_index": 1,
                "explanation": "A 15-probe rolling window smooths transient noise while reacting quickly to degradation.",
            },
        ],
        5: [
            {
                "question": "Why does NetGuardian serve separate 1080p, 720p, and 480p MP4 files?",
                "options": [
                    "Only changing the UI label would still waste full 1080p bandwidth",
                    "HTML5 video tags require 3 identical files",
                    "480p files cannot play audio",
                    "1080p files are smaller than 480p",
                ],
                "correct_index": 0,
                "explanation": "Genuine bitrate switching requires transferring genuinely smaller lower-resolution streams.",
            },
            {
                "question": "What happens to the video playback position when quality switches automatically?",
                "options": [
                    "It resets to 00:00",
                    "It preserves currentTime and play/pause state",
                    "It closes the browser tab",
                    "It mutes the audio permanently",
                ],
                "correct_index": 1,
                "explanation": "AdaptiveMediaPlayer saves currentTime before switching sources and seeks back seamlessly.",
            },
            {
                "question": "When does the policy engine allow stepping quality back up to 1080p?",
                "options": [
                    "Immediately after 1 fast ping",
                    "Only after cooldown and sustained low degradation risk",
                    "Never",
                    "Only when offline",
                ],
                "correct_index": 1,
                "explanation": "Cooldowns and hysteresis prevent rapid flickering on borderline connections.",
            },
        ],
        6: [
            {
                "question": "Which features capture the velocity of network changes in NetGuardian?",
                "options": [
                    "latency_trend and throughput_trend slopes",
                    "user_id and course_id",
                    "HTML tag count",
                    "CSS color hex codes",
                ],
                "correct_index": 0,
                "explanation": "Linear regression slopes over trailing windows detect rising latency and falling throughput early.",
            },
            {
                "question": "How does NetGuardian avoid temporal data leakage during model training?",
                "options": [
                    "By shuffling all rows randomly",
                    "By splitting entire sessions chronologically",
                    "By training on the test set",
                    "By removing timestamps",
                ],
                "correct_index": 1,
                "explanation": "Session-chronological splitting ensures the test set contains unseen future sessions.",
            },
            {
                "question": "How far ahead does NetGuardian's feature label look for degradation?",
                "options": [
                    "0 seconds",
                    "Approximately 15 seconds (4 probe steps)",
                    "24 hours",
                    "1 millisecond",
                ],
                "correct_index": 1,
                "explanation": "4 future steps at 4-second intervals correspond to a ~15-second proactive warning horizon.",
            },
        ],
        7: [
            {
                "question": "Why are noisy-but-safe sessions included in the training dataset?",
                "options": [
                    "To teach the classifier not to trigger false positives on minor bumps",
                    "To reduce precision to zero",
                    "To increase packet loss",
                    "To make training slower",
                ],
                "correct_index": 0,
                "explanation": "Realistic benign variance keeps the False-Positive Rate low (~6.1%).",
            },
            {
                "question": "How does Random Forest compare to the threshold baseline on lead time?",
                "options": [
                    "13.8s vs 4.0s average lead time",
                    "0.5s vs 20s",
                    "They have identical lead times",
                    "Random Forest cannot predict ahead",
                ],
                "correct_index": 0,
                "explanation": "By using trend features, Random Forest provides ~13.8s average lead time vs. 4.0s for reactive thresholds.",
            },
            {
                "question": "What happens if ml/model.pkl is missing at inference time?",
                "options": [
                    "The server crashes with 500",
                    "It falls back to a clearly labelled threshold baseline",
                    "It returns random numbers",
                    "It deletes PostgreSQL",
                ],
                "correct_index": 1,
                "explanation": "Graceful fallback ensures predictions remain available and transparently labelled.",
            },
        ],
        8: [
            {
                "question": "Which assets are precached by Workbox during the Vite PWA build?",
                "options": [
                    "Static JS, CSS, and HTML app shell bundles",
                    "PostgreSQL binary logs",
                    "Python .venv packages",
                    "External third-party ads",
                ],
                "correct_index": 0,
                "explanation": "Precaching the compiled app shell lets the UI boot even when offline.",
            },
            {
                "question": "What happens when a NetworkFirst request times out after 4 seconds?",
                "options": [
                    "Workbox serves the cached response if available",
                    "The browser erases IndexedDB",
                    "It retries 1,000 times synchronously",
                    "It redirects to an external site",
                ],
                "correct_index": 0,
                "explanation": "A short network timeout prevents indefinite loading spinners on stalled connections.",
            },
            {
                "question": "Which protocol is required for Service Workers in production deployments?",
                "options": [
                    "FTP",
                    "HTTPS (secure context)",
                    "Telnet",
                    "SMTP",
                ],
                "correct_index": 1,
                "explanation": "Browsers require HTTPS (or localhost for dev) to register Service Workers.",
            },
        ],
        9: [
            {
                "question": "What minimum response size triggers FastAPI GZipMiddleware in NetGuardian?",
                "options": [
                    "500 bytes",
                    "50 megabytes",
                    "1 byte",
                    "10 gigabytes",
                ],
                "correct_index": 0,
                "explanation": "GZipMiddleware(minimum_size=500) compresses JSON and text payloads >= 500 bytes.",
            },
            {
                "question": "Which browser API provides local storage usage estimates in Offline Center?",
                "options": [
                    "navigator.storage.estimate()",
                    "window.alert()",
                    "document.cookie",
                    "navigator.vibrate()",
                ],
                "correct_index": 0,
                "explanation": "StorageManager.estimate() reports approximate origin storage usage.",
            },
            {
                "question": "What does NetGuardian's Offline Center display before claiming a lesson is offline-ready?",
                "options": [
                    "Actual presence in IndexedDB (offlineDb.lessons)",
                    "A static hardcoded green badge",
                    "Random guesses",
                    "Only the user's username",
                ],
                "correct_index": 0,
                "explanation": "Offline availability is strictly derived from real IndexedDB records.",
            },
        ],
    }

    first = {
        "question": primary_question,
        "options": primary_options,
        "correct_index": primary_correct_index,
        "explanation": f"Core checkpoint concept for Lesson #{lesson_id}.",
    }
    extras = extra_by_lesson.get(lesson_id, [])
    return [first, *extras]

import json
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.learning import Course, Lesson, User, UserProgress


def seed_initial_data(db: Session) -> None:
    """Idempotently populate demo user, courses, lessons, and initial progress."""
    user = db.query(User).filter(User.username == "alex.rivera").first()
    if not user:
        user = User(
            username="alex.rivera",
            full_name="Alex Rivera",
            email="alex.rivera@netguardian.edu",
            password_hash=hash_password("password123"),
            role="student",
        )
        db.add(user)
        db.flush()
    elif not user.password_hash:
        user.password_hash = hash_password("password123")
        db.flush()

    courses_payload = [
        {
            "slug": "distributed-systems-resilience",
            "title": "Distributed Systems & Network Resilience",
            "description": (
                "Master fault-tolerant architectures, adaptive backpressure, "
                "consensus protocols, and offline-first synchronization patterns."
            ),
            "instructor": "Dr. Elena Vance",
            "category": "Systems Engineering",
            "difficulty": "Intermediate",
            "estimated_hours": 6.5,
            "lessons": [
                {
                    "order_index": 1,
                    "title": "Anatomy of Network Degradation",
                    "summary": "Understand latency spikes, jitter, packet loss, and bandwidth throttling in modern web environments.",
                    "content_markdown": (
                        "### Anatomy of Network Degradation\n\n"
                        "Traditional web applications treat connectivity as binary: online or offline. "
                        "In reality, mobile and congested Wi-Fi networks exhibit **gradual degradation**—rising RTT, "
                        "elevated jitter, and transient packet loss—seconds before a full disconnect.\n\n"
                        "#### Key Metrics\n"
                        "- **Latency (RTT):** Round-trip time between client and origin.\n"
                        "- **Jitter:** Variance in packet arrival times; a leading indicator of congestion.\n"
                        "- **Failure Ratio:** Proportion of timed-out or 5xx/network-error requests.\n"
                    ),
                    "duration_minutes": 14,
                    "estimated_size_kb": 420,
                    "priority": "critical",
                    "quiz_question": "Which metric often rises as an early indicator of network congestion before complete disconnection?",
                    "quiz_options": [
                        "Latency jitter and variance",
                        "CSS bundle size",
                        "Browser localStorage quota",
                        "CPU clock speed",
                    ],
                    "quiz_correct_index": 0,
                },
                {
                    "order_index": 2,
                    "title": "Proactive Prefetching & Cache Budgets",
                    "summary": "Design priority queues and storage-aware prefetching strategies that act before connectivity drops.",
                    "content_markdown": (
                        "### Proactive Prefetching & Cache Budgets\n\n"
                        "When a predictive model flags rising degradation risk, the application has a narrow window "
                        "(10–15 seconds) to fetch high-value assets.\n\n"
                        "#### Prioritization Rules\n"
                        "1. **Critical:** Active lesson text, quiz definitions, and pending user state.\n"
                        "2. **High:** Next sequential lesson and essential diagrams.\n"
                        "3. **Low:** Optional high-bitrate media and background analytics.\n"
                    ),
                    "duration_minutes": 18,
                    "estimated_size_kb": 680,
                    "priority": "high",
                    "quiz_question": "What should be prioritized first during a predicted 15-second degradation window?",
                    "quiz_options": [
                        "4K promotional videos",
                        "Next lesson content and quiz resources",
                        "Non-essential telemetry beacons",
                        "Unrelated course thumbnails",
                    ],
                    "quiz_correct_index": 1,
                },
                {
                    "order_index": 3,
                    "title": "Idempotent Sync Queues & Conflict Resolution",
                    "summary": "Build persistent IndexedDB queues with idempotency keys and version-checked recovery.",
                    "content_markdown": (
                        "### Idempotent Sync Queues & Conflict Resolution\n\n"
                        "Offline writes must survive browser restarts and never duplicate on retry.\n\n"
                        "- Attach a unique **idempotency key** to every queued mutation.\n"
                        "- Track **version numbers** so stale local edits never blindly overwrite newer server state.\n"
                        "- Use exponential backoff with jitter when replaying operations.\n"
                    ),
                    "duration_minutes": 20,
                    "estimated_size_kb": 540,
                    "priority": "high",
                    "quiz_question": "Why are idempotency keys essential in a persistent sync queue?",
                    "quiz_options": [
                        "To compress video streams",
                        "To prevent duplicate operations when retries occur",
                        "To bypass CORS restrictions",
                        "To increase network latency",
                    ],
                    "quiz_correct_index": 1,
                },
            ],
        },
        {
            "slug": "adaptive-web-performance",
            "title": "Adaptive Web Performance & Offline Architecture",
            "description": (
                "Learn how Service Workers, IndexedDB, and adaptive media pipelines keep web apps responsive under harsh networks."
            ),
            "instructor": "Marcus Chen",
            "category": "Web Architecture",
            "difficulty": "Advanced",
            "estimated_hours": 5.0,
            "lessons": [
                {
                    "order_index": 1,
                    "title": "Browser Telemetry with Performance & Resource Timing APIs",
                    "summary": "Measure real request timings without relying exclusively on limited NetworkInformation APIs.",
                    "content_markdown": (
                        "### Browser Telemetry with Performance APIs\n\n"
                        "Because `navigator.connection` has limited cross-browser support, resilient apps combine "
                        "**PerformanceResourceTiming** entries with lightweight active probes.\n\n"
                        "This yields accurate, real-time RTT, transfer size, and failure rate measurements."
                    ),
                    "duration_minutes": 16,
                    "estimated_size_kb": 390,
                    "priority": "high",
                    "quiz_question": "Why shouldn't a web app rely exclusively on navigator.connection?",
                    "quiz_options": [
                        "It is only available in Python",
                        "Browser support is limited and values can be coarse",
                        "It deletes IndexedDB entries",
                        "It blocks Service Workers",
                    ],
                    "quiz_correct_index": 1,
                },
                {
                    "order_index": 2,
                    "title": "Adaptive Media Bitrate Switching with Hysteresis",
                    "summary": "Switch between 1080p, 720p, and 480p streams smoothly without oscillation.",
                    "content_markdown": (
                        "### Adaptive Media Bitrate Switching\n\n"
                        "Rapidly toggling between 1080p and 480p degrades user experience. "
                        "Applying **hysteresis and cooldown windows** ensures smooth downgrades when degradation is predicted "
                        "and gradual upgrades only after stability is confirmed."
                    ),
                    "duration_minutes": 15,
                    "estimated_size_kb": 720,
                    "priority": "medium",
                    "quiz_question": "What is the purpose of hysteresis in adaptive media switching?",
                    "quiz_options": [
                        "To force 1080p playback offline",
                        "To prevent rapid oscillation between quality levels",
                        "To disable audio tracks",
                        "To increase packet loss",
                    ],
                    "quiz_correct_index": 1,
                },
            ],
        },
        {
            "slug": "ml-realtime-telemetry",
            "title": "Machine Learning for Real-Time Telemetry",
            "description": (
                "Engineer time-windowed network features without data leakage and benchmark Random Forest models against threshold baselines."
            ),
            "instructor": "Dr. Priya Raman",
            "category": "Applied ML",
            "difficulty": "Intermediate",
            "estimated_hours": 4.5,
            "lessons": [
                {
                    "order_index": 1,
                    "title": "Time-Windowed Feature Engineering Without Leakage",
                    "summary": "Compute rolling latency slopes, throughput trends, and jitter strictly from past observations.",
                    "content_markdown": (
                        "### Time-Windowed Feature Engineering\n\n"
                        "Randomly shuffling sequential network samples leaks future state into training. "
                        "Instead, split sessions chronologically and compute slopes (`np.polyfit`) strictly over trailing windows."
                    ),
                    "duration_minutes": 17,
                    "estimated_size_kb": 460,
                    "priority": "high",
                    "quiz_question": "Why must sequential telemetry datasets use time-aware session splits instead of random row splits?",
                    "quiz_options": [
                        "Random splits reduce dataset file size",
                        "Random splits leak correlated future observations into training",
                        "Time-aware splits disable Scikit-learn",
                        "Session splits remove latency features",
                    ],
                    "quiz_correct_index": 1,
                },
                {
                    "order_index": 2,
                    "title": "Evaluating Classifiers with Lead Time & FPR",
                    "summary": "Measure precision, recall, F1-score, confusion matrices, and average warning lead time.",
                    "content_markdown": (
                        "### Evaluating Predictive Alerts\n\n"
                        "Accuracy alone is misleading on imbalanced network traces. "
                        "Track **False-Positive Rate**, **F1-score**, and **Prediction Lead Time** (seconds before degradation hits)."
                    ),
                    "duration_minutes": 15,
                    "estimated_size_kb": 410,
                    "priority": "medium",
                    "quiz_question": "What does prediction lead time measure in NetGuardian?",
                    "quiz_options": [
                        "How long it takes to install Python packages",
                        "How many seconds ahead of degradation the model raises an alert",
                        "The total size of the SQLite file",
                        "The browser viewport width",
                    ],
                    "quiz_correct_index": 1,
                },
            ],
        },
        {
            "slug": "cloud-edge-caching",
            "title": "Cloud & Edge Caching Strategies",
            "description": (
                "Combine Workbox Service Workers, HTTP GZip compression, and IndexedDB storage quotas for resilient web delivery."
            ),
            "instructor": "Liam O'Connor",
            "category": "Cloud & Edge",
            "difficulty": "Beginner",
            "estimated_hours": 4.0,
            "lessons": [
                {
                    "order_index": 1,
                    "title": "Workbox Service Worker Routing Strategies",
                    "summary": "Choose between CacheFirst, NetworkFirst, and StaleWhileRevalidate for static vs. API assets.",
                    "content_markdown": (
                        "### Workbox Routing Strategies\n\n"
                        "- **Precache:** Immutable JS/CSS app shell bundles.\n"
                        "- **NetworkFirst (with timeout):** Dynamic course & lesson APIs so fresh data wins online while cached data serves offline."
                    ),
                    "duration_minutes": 14,
                    "estimated_size_kb": 380,
                    "priority": "high",
                    "quiz_question": "Which Workbox strategy tries the network first with a timeout before falling back to cache?",
                    "quiz_options": [
                        "NetworkOnly",
                        "NetworkFirst",
                        "CacheOnly",
                        "NoOpStrategy",
                    ],
                    "quiz_correct_index": 1,
                },
                {
                    "order_index": 2,
                    "title": "Payload Compression & Storage Quotas",
                    "summary": "Reduce wire transfer with GZip and enforce TTL expiration on local prefetch caches.",
                    "content_markdown": (
                        "### Compression & Storage Budgets\n\n"
                        "Enabling `GZipMiddleware` shrinks JSON and lesson payloads dramatically on constrained links, "
                        "while TTL metadata ensures local caches never exceed browser quotas."
                    ),
                    "duration_minutes": 13,
                    "estimated_size_kb": 350,
                    "priority": "medium",
                    "quiz_question": "Why should a prefetch cache enforce a storage budget and TTL expiration?",
                    "quiz_options": [
                        "To prevent exhausting browser storage with stale assets",
                        "To increase video bitrate to 8K",
                        "To disable IndexedDB",
                        "To block Service Worker registration",
                    ],
                    "quiz_correct_index": 0,
                },
            ],
        },
    ]

    first_lesson_id: int | None = None
    for c_data in courses_payload:
        existing_course = db.query(Course).filter(Course.slug == c_data["slug"]).first()
        if existing_course is not None:
            continue
        lessons_data = c_data.pop("lessons")
        course = Course(**c_data)
        db.add(course)
        db.flush()
        for l_data in lessons_data:
            lesson = Lesson(
                course_id=course.id,
                order_index=l_data["order_index"],
                title=l_data["title"],
                summary=l_data["summary"],
                content_markdown=l_data["content_markdown"],
                duration_minutes=l_data["duration_minutes"],
                estimated_size_kb=l_data["estimated_size_kb"],
                priority=l_data["priority"],
                quiz_question=l_data["quiz_question"],
                quiz_options_json=json.dumps(l_data["quiz_options"]),
                quiz_correct_index=l_data["quiz_correct_index"],
            )
            db.add(lesson)
            db.flush()
            if first_lesson_id is None:
                first_lesson_id = lesson.id

    if first_lesson_id is not None and db.query(UserProgress).filter(UserProgress.user_id == user.id).count() == 0:
        db.add(
            UserProgress(
                user_id=user.id,
                lesson_id=first_lesson_id,
                completed=True,
                progress_percent=100,
                notes="Initial observation: jitter spikes precede packet loss by several seconds.",
                selected_quiz_answer=0,
                quiz_score=100,
                version=1,
            )
        )

    db.commit()

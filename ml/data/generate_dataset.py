"""
Generates a labelled time-series dataset from controlled network simulation scenarios.
Each probe step represents a 4-second interval (4 steps = 16s, ~15s prediction horizon).
"""

from pathlib import Path
import numpy as np
import pandas as pd

OUTPUT_CSV = Path(__file__).resolve().parent / "network_telemetry_sessions.csv"


def _simulate_session(session_id: int, scenario: str, rng: np.random.Generator, steps: int = 80) -> pd.DataFrame:
    rows = []
    for step in range(steps):
        if scenario == "stable_wifi":
            latency = rng.normal(48, 8)
            jitter = rng.normal(6, 2)
            throughput = rng.normal(18, 2.5)
            failure_rate = max(0.0, rng.normal(0.2, 0.5))
            packet_loss = max(0.0, rng.normal(0.1, 0.2))
            is_online = True
        elif scenario == "gradual_congestion":
            # Stable first 25 steps, then gradual latency/jitter ramp-up into degradation
            if step < 25:
                latency = rng.normal(55, 10)
                jitter = rng.normal(8, 3)
                throughput = rng.normal(15, 2.0)
                failure_rate = 0.0
                packet_loss = 0.0
            elif step < 45:
                progress = (step - 25) / 20.0
                latency = rng.normal(70 + progress * 260, 18)
                jitter = rng.normal(12 + progress * 55, 8)
                throughput = rng.normal(14 - progress * 11.5, 1.2)
                failure_rate = max(0.0, rng.normal(progress * 12, 2.0))
                packet_loss = max(0.0, rng.normal(progress * 8, 1.5))
            else:
                latency = rng.normal(380, 45)
                jitter = rng.normal(70, 15)
                throughput = rng.normal(1.6, 0.5)
                failure_rate = max(0.0, rng.normal(18, 5))
                packet_loss = max(0.0, rng.normal(10, 3))
            is_online = True
        elif scenario == "intermittent_drop":
            cycle = step % 28
            if cycle < 14:
                latency = rng.normal(65, 12)
                jitter = rng.normal(10, 4)
                throughput = rng.normal(12, 2)
                failure_rate = 0.0
                packet_loss = 0.0
                is_online = True
            elif cycle < 20:
                # Pre-dropout warning ramp
                latency = rng.normal(240 + (cycle - 14) * 45, 25)
                jitter = rng.normal(55, 12)
                throughput = rng.normal(2.4, 0.6)
                failure_rate = max(0.0, rng.normal(12, 4))
                packet_loss = max(0.0, rng.normal(9, 3))
                is_online = True
            else:
                latency = 0.0
                jitter = 0.0
                throughput = 0.0
                failure_rate = 100.0
                packet_loss = 100.0
                is_online = False
        elif scenario == "recovery":
            if step < 30:
                latency = rng.normal(420, 50)
                jitter = rng.normal(80, 18)
                throughput = rng.normal(1.2, 0.4)
                failure_rate = max(0.0, rng.normal(22, 6))
                packet_loss = max(0.0, rng.normal(14, 4))
            else:
                recovery = min(1.0, (step - 30) / 18.0)
                latency = rng.normal(420 - recovery * 360, 20)
                jitter = rng.normal(80 - recovery * 70, 8)
                throughput = rng.normal(1.2 + recovery * 14, 1.5)
                failure_rate = max(0.0, rng.normal(22 * (1 - recovery), 2.0))
                packet_loss = max(0.0, rng.normal(14 * (1 - recovery), 1.5))
            is_online = True
        else:  # noisy_but_safe
            latency = rng.normal(115, 22)
            jitter = rng.normal(20, 6)
            throughput = rng.normal(8.5, 1.5)
            failure_rate = max(0.0, rng.normal(1.0, 1.0))
            packet_loss = max(0.0, rng.normal(0.5, 0.5))
            is_online = True

        rows.append(
            {
                "session_id": session_id,
                "scenario": scenario,
                "step": step,
                "latency_ms": round(max(0.0, float(latency)), 2),
                "jitter_ms": round(max(0.0, float(jitter)), 2),
                "throughput_mbps": round(max(0.05 if is_online else 0.0, float(throughput)), 3),
                "failure_rate": round(min(100.0, max(0.0, float(failure_rate))), 2),
                "packet_loss_pct": round(min(100.0, max(0.0, float(packet_loss))), 2),
                "is_online": is_online,
            }
        )
    return pd.DataFrame(rows)


def generate_dataset(seed: int = 42, sessions_per_scenario: int = 12) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    scenarios = [
        "stable_wifi",
        "gradual_congestion",
        "intermittent_drop",
        "recovery",
        "noisy_but_safe",
    ]
    frames = []
    session_id = 1
    for _ in range(sessions_per_scenario):
        for scenario in scenarios:
            frames.append(_simulate_session(session_id, scenario, rng))
            session_id += 1
    df = pd.concat(frames, ignore_index=True)
    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(OUTPUT_CSV, index=False)
    return df


if __name__ == "__main__":
    generated = generate_dataset()
    print(f"Generated {len(generated)} telemetry rows at {OUTPUT_CSV}")

import asyncio
import os
import tempfile
import httpx
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import create_app


def _create_test_app():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app = create_app(init_db_on_startup=False)
    app.dependency_overrides[get_db] = override_get_db
    return app, engine, db_path


def test_ping_and_telemetry_lifecycle():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            ping_res = await client.get("/api/network/ping")
            assert ping_res.status_code == 200
            assert ping_res.json()["ok"] is True

            # Record 2 live samples and 1 simulated sample
            for latency, throughput in [(45.0, 12.5), (65.0, 10.5)]:
                res = await client.post(
                    "/api/network/telemetry",
                    json={
                        "source": "live_browser",
                        "is_simulated": False,
                        "latency_ms": latency,
                        "jitter_ms": 8.0,
                        "throughput_mbps": throughput,
                        "success_rate": 100.0,
                        "failure_rate": 0.0,
                        "packet_loss_pct": 0.0,
                        "is_online": True,
                        "effective_connection_type": "4g",
                        "sample_window_size": 5,
                    },
                )
                assert res.status_code == 200

            sim_res = await client.post(
                "/api/network/telemetry",
                json={
                    "source": "simulated",
                    "is_simulated": True,
                    "latency_ms": 580.0,
                    "jitter_ms": 95.0,
                    "throughput_mbps": 0.7,
                    "success_rate": 75.0,
                    "failure_rate": 25.0,
                    "packet_loss_pct": 15.0,
                    "is_online": True,
                    "effective_connection_type": "2g",
                    "sample_window_size": 5,
                },
            )
            assert sim_res.status_code == 200

            live_status = (await client.get("/api/network/status?is_simulated=false")).json()
            assert live_status["has_data"] is True
            assert live_status["network_state"] == "NORMAL"
            assert live_status["rolling_avg_latency_ms"] == 55.0

            sim_status = (await client.get("/api/network/status?is_simulated=true")).json()
            assert sim_status["has_data"] is True
            assert sim_status["network_state"] == "CRITICAL"

            live_history = (await client.get("/api/network/history?is_simulated=false")).json()
            assert len(live_history) == 2
            assert all(item["is_simulated"] is False for item in live_history)

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

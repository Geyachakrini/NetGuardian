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


def test_prediction_endpoint_and_history():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            stable_samples = [
                {
                    "latency_ms": 42.0,
                    "jitter_ms": 4.0,
                    "throughput_mbps": 16.0,
                    "failure_rate": 0.0,
                    "packet_loss_pct": 0.0,
                    "is_online": True,
                }
                for _ in range(5)
            ]
            res_stable = await client.post(
                "/api/network/predict",
                json={"is_simulated": False, "horizon_seconds": 15, "samples": stable_samples},
            )
            assert res_stable.status_code == 200
            stable_data = res_stable.json()
            assert stable_data["predicted_state"] == "NORMAL"
            assert stable_data["degradation_probability"] < 0.5

            degrading_samples = [
                {
                    "latency_ms": 140.0 + idx * 45.0,
                    "jitter_ms": 20.0 + idx * 14.0,
                    "throughput_mbps": max(1.0, 9.0 - idx * 1.8),
                    "failure_rate": idx * 4.0,
                    "packet_loss_pct": idx * 2.5,
                    "is_online": True,
                }
                for idx in range(5)
            ]
            res_deg = await client.post(
                "/api/network/predict",
                json={"is_simulated": True, "horizon_seconds": 15, "samples": degrading_samples},
            )
            assert res_deg.status_code == 200
            deg_data = res_deg.json()
            assert deg_data["degradation_probability"] >= 0.42
            assert deg_data["predicted_state"] in ("DEGRADING", "CRITICAL")

            hist_res = await client.get("/api/network/predictions?limit=10")
            assert hist_res.status_code == 200
            assert len(hist_res.json()) == 2

            metrics_res = await client.get("/api/network/model-metrics")
            assert metrics_res.status_code == 200

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

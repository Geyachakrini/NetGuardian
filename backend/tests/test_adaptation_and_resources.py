import asyncio
import os
import tempfile
import httpx
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import create_app
from app.services.seed import seed_initial_data


def _create_test_app():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app = create_app(init_db_on_startup=False)
    app.dependency_overrides[get_db] = override_get_db
    return app, engine, db_path


def test_adaptation_policy_hysteresis_and_cooldown():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            # Escalate immediately from NORMAL to CRITICAL on high predicted probability
            res1 = await client.post(
                "/api/adaptation/policy",
                json={
                    "current_state": "DEGRADING",
                    "predicted_state": "CRITICAL",
                    "degradation_probability": 0.82,
                    "is_online": True,
                    "cooldown_seconds": 30,
                },
            )
            assert res1.status_code == 200
            data1 = res1.json()
            assert data1["policy"]["active_mode"] == "CRITICAL"
            assert data1["policy"]["media_quality"] == "480p"
            assert len(data1["recent_events"]) == 1

            # Immediate recovery attempt should be held in CRITICAL by 30s cooldown
            res2 = await client.post(
                "/api/adaptation/policy",
                json={
                    "current_state": "NORMAL",
                    "predicted_state": "NORMAL",
                    "degradation_probability": 0.1,
                    "is_online": True,
                    "cooldown_seconds": 30,
                },
            )
            assert res2.status_code == 200
            data2 = res2.json()
            assert data2["policy"]["active_mode"] == "CRITICAL"
            assert data2["policy"]["cooldown_active"] is True

            # With cooldown_seconds=0, recovery steps down gradually CRITICAL -> DEGRADING
            res3 = await client.post(
                "/api/adaptation/policy",
                json={
                    "current_state": "NORMAL",
                    "predicted_state": "NORMAL",
                    "degradation_probability": 0.1,
                    "is_online": True,
                    "cooldown_seconds": 0,
                },
            )
            assert res3.status_code == 200
            assert res3.json()["policy"]["active_mode"] == "DEGRADING"

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)


def test_resources_prefetch_and_distinct_media_sizes():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res_list = await client.get("/api/resources")
            assert res_list.status_code == 200
            items = res_list.json()
            assert len(items) >= 5

            plan_res = await client.post(
                "/api/resources/prefetch",
                json={"mode": "DEGRADING", "max_budget_kb": 1500, "already_cached_ids": []},
            )
            assert plan_res.status_code == 200
            plan = plan_res.json()
            assert plan["selected_size_kb"] <= 1500
            assert plan["selected_count"] > 0

            r480 = await client.get("/api/resources/media/480p")
            r720 = await client.get("/api/resources/media/720p")
            r1080 = await client.get("/api/resources/media/1080p")
            assert r480.status_code == 200
            assert r720.status_code == 200
            assert r1080.status_code == 200
            assert len(r480.content) < len(r720.content) < len(r1080.content)

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

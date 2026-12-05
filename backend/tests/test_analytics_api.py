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


def test_analytics_summary_and_benchmark():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            summary_res = await client.get("/api/analytics")
            assert summary_res.status_code == 200
            data = summary_res.json()
            assert len(data["latest_benchmark_pair"]) == 2

            bench_res = await client.post("/api/analytics/benchmark?scenario_name=packet_loss_test")
            assert bench_res.status_code == 200
            pair = bench_res.json()
            assert len(pair) == 2
            normal = next(item for item in pair if item["mode"] == "normal")
            adaptive = next(item for item in pair if item["mode"] == "adaptive")
            assert adaptive["failed_requests"] < normal["failed_requests"]
            assert adaptive["resource_availability_pct"] >= normal["resource_availability_pct"]
            assert adaptive["data_transferred_kb"] < normal["data_transferred_kb"]

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

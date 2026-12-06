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


def test_sync_idempotency_and_conflict_handling():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            login_res = await client.post(
                "/api/auth/login",
                json={"email_or_username": "alex.rivera", "password": "password123"},
            )
            assert login_res.status_code == 200
            headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

            lessons = (await client.get("/api/lessons")).json()
            target_lesson = lessons[1]

            # 1. First sync operation succeeds
            op_payload = {
                "operations": [
                    {
                        "idempotency_key": "op-unique-001",
                        "operation_type": "note_save",
                        "payload": {
                            "lesson_id": target_lesson["id"],
                            "notes": "Offline study note",
                            "progress_percent": 60,
                        },
                    }
                ]
            }
            res1 = await client.post("/api/sync", headers=headers, json=op_payload)
            assert res1.status_code == 200
            data1 = res1.json()
            assert data1["completed_count"] == 1
            assert data1["results"][0]["status"] == "completed"
            assert data1["results"][0]["server_version"] == 1

            # 2. Re-sending exact same idempotency_key does not duplicate or increment version
            res2 = await client.post("/api/sync", headers=headers, json=op_payload)
            assert res2.status_code == 200
            data2 = res2.json()
            assert data2["results"][0]["status"] == "already_processed"
            assert data2["results"][0]["server_version"] == 1

            # 3. Advance server version to 2
            await client.post(
                "/api/progress",
                headers=headers,
                json={
                    "lesson_id": target_lesson["id"],
                    "notes": "Newer server edit",
                    "client_version": 1,
                },
            )

            # 4. Stale client operation with client_version=1 triggers conflict instead of overwriting
            stale_res = await client.post(
                "/api/sync",
                headers=headers,
                json={
                    "operations": [
                        {
                            "idempotency_key": "op-stale-002",
                            "operation_type": "note_save",
                            "client_version": 1,
                            "payload": {
                                "lesson_id": target_lesson["id"],
                                "notes": "Older offline note",
                            },
                        }
                    ]
                },
            )
            assert stale_res.status_code == 200
            stale_data = stale_res.json()
            assert stale_data["conflict_count"] == 1
            assert stale_data["results"][0]["status"] == "conflict"

            status_res = await client.get("/api/sync/status")
            assert status_res.status_code == 200
            assert status_res.json()["total_processed"] == 2

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

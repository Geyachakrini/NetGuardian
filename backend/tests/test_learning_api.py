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


def test_health_and_seeded_courses():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            health_res = await client.get("/api/health")
            assert health_res.status_code == 200
            health_data = health_res.json()
            assert health_data["status"] == "ok"
            assert health_data["database_connected"] is True

            courses_res = await client.get("/api/courses")
            assert courses_res.status_code == 200
            courses = courses_res.json()
            assert len(courses) == 4
            assert courses[0]["lesson_count"] == 3

            lessons_res = await client.get(f"/api/lessons?course_id={courses[0]['id']}")
            assert lessons_res.status_code == 200
            lessons = lessons_res.json()
            assert len(lessons) == 3

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)


def test_progress_upsert_and_version_conflict():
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
            assert len(target_lesson["quiz_questions"]) == 4

            res1 = await client.post(
                "/api/progress",
                headers=headers,
                json={
                    "lesson_id": target_lesson["id"],
                    "completed": True,
                    "progress_percent": 100,
                    "notes": "Saved during Phase 1 test",
                    "quiz_answers": [
                        target_lesson["quiz_questions"][0]["correct_index"],
                        target_lesson["quiz_questions"][1]["correct_index"],
                        99,
                        99,
                    ],
                },
            )
            assert res1.status_code == 200
            data1 = res1.json()
            assert data1["version"] == 1
            assert data1["quiz_score"] == 50

            res2 = await client.post(
                "/api/progress",
                headers=headers,
                json={
                    "lesson_id": target_lesson["id"],
                    "notes": "Updated notes",
                    "client_version": 1,
                },
            )
            assert res2.status_code == 200
            assert res2.json()["version"] == 2

            stale_res = await client.post(
                "/api/progress",
                headers=headers,
                json={
                    "lesson_id": target_lesson["id"],
                    "notes": "Stale overwrite attempt",
                    "client_version": 1,
                },
            )
            assert stale_res.status_code == 409

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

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


def test_register_login_and_protected_routes():
    app, engine, db_path = _create_test_app()

    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            # Unauthenticated access to protected route returns 401
            unauth_res = await client.get("/api/progress")
            assert unauth_res.status_code == 401

            # Register a new student
            reg_res = await client.post(
                "/api/auth/register",
                json={
                    "username": "priya.nair",
                    "full_name": "Priya Nair",
                    "email": "priya@netguardian.edu",
                    "password": "securepassword1",
                },
            )
            assert reg_res.status_code == 201
            reg_data = reg_res.json()
            assert reg_data["user"]["username"] == "priya.nair"
            token = reg_data["access_token"]

            me_res = await client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert me_res.status_code == 200
            assert me_res.json()["email"] == "priya@netguardian.edu"

            # Wrong password fails with 401
            bad_login = await client.post(
                "/api/auth/login",
                json={"email_or_username": "alex.rivera", "password": "wrong"},
            )
            assert bad_login.status_code == 401

            # Demo seeded student login succeeds
            demo_login = await client.post(
                "/api/auth/login",
                json={"email_or_username": "alex.rivera", "password": "password123"},
            )
            assert demo_login.status_code == 200
            assert demo_login.json()["user"]["username"] == "alex.rivera"

    try:
        asyncio.run(_run())
    finally:
        engine.dispose()
        if os.path.exists(db_path):
            os.remove(db_path)

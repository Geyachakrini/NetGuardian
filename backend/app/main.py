from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import adaptation as _adaptation_models  # noqa: F401
from app.models import analytics as _analytics_models  # noqa: F401
from app.models import learning as _learning_models  # noqa: F401
from app.models import network as _network_models  # noqa: F401
from app.models import prediction as _prediction_models  # noqa: F401
from app.models import sync as _sync_models  # noqa: F401
from app.routes import adaptation, analytics, auth, health, learning, network, prediction, resources, sync
from app.services.seed import seed_initial_data


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


def create_app(init_db_on_startup: bool = True) -> FastAPI:
    settings = get_settings()

    @asynccontextmanager
    async def app_lifespan(_: FastAPI):
        if init_db_on_startup:
            Base.metadata.create_all(bind=engine)
            db = SessionLocal()
            try:
                seed_initial_data(db)
            finally:
                db.close()
        yield

    app = FastAPI(
        title="NetGuardian API",
        description="Predictive Network Intelligence & Adaptive Web Experience (SNH-WD-04)",
        version="0.1.0",
        lifespan=app_lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=500)

    app.include_router(health.router, prefix=settings.api_prefix)
    app.include_router(auth.router, prefix=settings.api_prefix)
    app.include_router(learning.router, prefix=settings.api_prefix)
    app.include_router(network.router, prefix=settings.api_prefix)
    app.include_router(prediction.router, prefix=settings.api_prefix)
    app.include_router(adaptation.router, prefix=settings.api_prefix)
    app.include_router(resources.router, prefix=settings.api_prefix)
    app.include_router(sync.router, prefix=settings.api_prefix)
    app.include_router(analytics.router, prefix=settings.api_prefix)

    return app


app = create_app()

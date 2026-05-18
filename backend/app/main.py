from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import api_router
from app.seed import seed_if_empty
from app.services.users import dedupe_users_by_email


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        dedupe_users_by_email(db)
        seed_if_empty(db)
    finally:
        db.close()
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router)


@app.get("/")
def root():
    """Évite un 404 sur la racine quand on ouvre l’API dans le navigateur."""
    return {
        "service": settings.app_name,
        "hint": "L’interface React tourne sur http://localhost:5173 (npm run dev dans frontend/).",
        "links": {
            "health": "/health",
            "docs": "/docs",
            "catalogue": "/api/resources",
        },
    }


@app.get("/health")
def health():
    return {"status": "ok"}

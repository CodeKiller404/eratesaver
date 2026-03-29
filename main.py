import logging
import sys
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import uvicorn
from apis.user_routes import router as user_router
from database.db import init_db

# ── Paths ──
BASE_DIR = Path(__file__).resolve().parent
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# ── Logging Configuration ──
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler("app.log", encoding="utf-8"),
    ],
)
logger = logging.getLogger(__name__)


# ── Lifespan (replaces deprecated on_event) ──
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting eRateSaver API...")
    await init_db()
    logger.info("eRateSaver API ready")
    yield
    logger.info("Shutting down eRateSaver API...")


# ── FastAPI App ──
app = FastAPI(
    title="eRateSaver API",
    description="Backend API for eRateSaver loan comparison platform",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Register Routes ──
app.include_router(user_router)

# ── Static files ──
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "eRateSaver API"}


@app.get("/")
async def serve_frontend(request: Request):
    """Serve the frontend HTML via Jinja2 template."""
    return templates.TemplateResponse("index.html", {"request": request})


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

"""FastAPI service exposing Docling-based PDF parsing for MightyDocs."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from docling_extractor import DoclingExtractor

load_dotenv()
logging.basicConfig(level=logging.INFO)
log = logging.getLogger("service_docling")

extractor: DoclingExtractor | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global extractor
    log.info("Loading Docling models (this can take a minute on first run)...")
    extractor = DoclingExtractor()
    log.info("Docling ready.")
    yield


app = FastAPI(title="MightyDocs Docling Service", lifespan=lifespan)

cors_origin = os.getenv("CORS_ORIGIN", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[cors_origin],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "ready": str(extractor is not None)}


@app.post("/parse")
async def parse(file: UploadFile = File(...)) -> dict:
    if extractor is None:
        raise HTTPException(status_code=503, detail="Extractor not yet ready")
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename")

    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file")

    try:
        return extractor.parse(file.filename, data)
    except Exception as exc:
        log.exception("Parse failed for %s", file.filename)
        raise HTTPException(status_code=500, detail=str(exc)) from exc

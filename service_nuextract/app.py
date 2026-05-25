"""FastAPI service exposing NuExtract template-driven JSON extraction."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()
logging.basicConfig(level=logging.INFO)
log = logging.getLogger("service_nuextract")

# pytorch (default): native Phi3 via transformers. gguf: 4-bit via llama.cpp,
# smaller and faster on CPU.
BACKEND = os.getenv("NUEXTRACT_BACKEND", "pytorch").lower()

extractor: Any = None


def _build_extractor():
    if BACKEND == "gguf":
        from gguf_extractor import GGUFExtractor

        log.info("Loading NuExtract GGUF backend (4-bit, ~2.4 GB)...")
        return GGUFExtractor()

    from nuextract_extractor import NuExtractor

    log.info("Loading NuExtract PyTorch backend (first run downloads ~3-4 GB)...")
    return NuExtractor()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global extractor
    extractor = _build_extractor()
    log.info("NuExtract ready (backend=%s, device=%s).", BACKEND, extractor.device)
    yield


app = FastAPI(title="MightyDocs NuExtract Service", lifespan=lifespan)

cors_origin = os.getenv("CORS_ORIGIN", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[cors_origin],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


class ExtractRequest(BaseModel):
    text: str
    template: dict[str, Any]
    max_input_tokens: int = 10_000
    # 1024 is ample for the JSON templates we use; the old 4000 let CPU
    # generation run ~4x longer than needed. Override per-request if a template
    # is unusually large.
    max_new_tokens: int = 1_024


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "ready": str(extractor is not None),
        "backend": BACKEND,
        "device": extractor.device if extractor else "",
    }


@app.post("/extract")
def extract(req: ExtractRequest) -> dict[str, Any]:
    if extractor is None:
        raise HTTPException(status_code=503, detail="Extractor not yet ready")
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Empty text")
    if not req.template:
        raise HTTPException(status_code=400, detail="Empty template")

    try:
        result = extractor.extract(
            req.text,
            req.template,
            max_input_tokens=req.max_input_tokens,
            max_new_tokens=req.max_new_tokens,
        )
        return {"result": result}
    except Exception as exc:
        log.exception("Extract failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc

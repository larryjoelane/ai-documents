"""4-bit GGUF backend for NuExtract via llama.cpp.

Drop-in alternative to NuExtractor (same extract() signature). Runs a
quantized NuExtract-v1.5 (~2.4 GB Q4_K_M) through llama-cpp-python, which is
much faster and lighter on CPU than the PyTorch/float path.

Select with NUEXTRACT_BACKEND=gguf.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any

from huggingface_hub import hf_hub_download
from llama_cpp import Llama

from sanitize import strip_currency_symbols

log = logging.getLogger(__name__)

REPO_ID = os.getenv("GGUF_REPO_ID", "bartowski/NuExtract-v1.5-GGUF")
FILENAME = os.getenv("GGUF_FILENAME", "NuExtract-v1.5-Q4_K_M.gguf")


class GGUFExtractor:
    """Loads a quantized NuExtract GGUF once, extracts on demand."""

    def __init__(self) -> None:
        log.info("Downloading/locating GGUF %s/%s", REPO_ID, FILENAME)
        model_path = hf_hub_download(repo_id=REPO_ID, filename=FILENAME)

        # n_ctx caps prompt+output tokens; NuExtract handles long docs so give
        # it generous context. n_threads=0 lets llama.cpp pick a sensible
        # default for the host. Override either via env.
        n_ctx = int(os.getenv("GGUF_N_CTX", "8192"))
        n_threads = int(os.getenv("GGUF_N_THREADS", "0")) or None

        # n_gpu_layers > 0 offloads that many transformer layers to the GPU.
        # Only takes effect if llama-cpp-python was built with a GPU backend
        # (e.g. Vulkan via wheels/build-vulkan.ps1); ignored on a CPU build.
        # -1 means "offload all layers". Default 0 = pure CPU.
        n_gpu_layers = int(os.getenv("GGUF_N_GPU_LAYERS", "0"))

        log.info(
            "Loading GGUF into llama.cpp (n_ctx=%d, n_gpu_layers=%d)",
            n_ctx,
            n_gpu_layers,
        )
        self.llm = Llama(
            model_path=model_path,
            n_ctx=n_ctx,
            n_threads=n_threads,
            n_gpu_layers=n_gpu_layers,
            verbose=False,
        )
        self.device = "gpu-gguf" if n_gpu_layers != 0 else "cpu-gguf"

    def extract(
        self,
        text: str,
        template: dict[str, Any],
        max_input_tokens: int = 10_000,  # unused; n_ctx governs input length
        max_new_tokens: int = 1_024,
    ) -> dict[str, Any]:
        text = strip_currency_symbols(text)
        tpl_str = json.dumps(template, indent=4)
        prompt = (
            "<|input|>\n"
            f"### Template:\n{tpl_str}\n"
            f"### Text:\n{text}\n\n"
            "<|output|>"
        )

        out = self.llm.create_completion(
            prompt=prompt,
            max_tokens=max_new_tokens,
            temperature=0.0,
            stop=["<|input|>", "<|end|>"],
        )
        body = out["choices"][0]["text"].strip()

        try:
            return json.loads(body)
        except json.JSONDecodeError as exc:
            log.warning("Model produced non-JSON output: %s", exc)
            return {"_raw": body, "_parse_error": str(exc)}

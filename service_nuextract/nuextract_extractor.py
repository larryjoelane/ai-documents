"""Thin wrapper around numind/NuExtract-v1.5.

NuExtract is a Phi-3.5-mini fine-tune purpose-built for template-driven JSON
extraction from text. Given a template (a JSON skeleton with empty leaves)
and an input text, it returns a filled-in JSON object.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

from sanitize import strip_currency_symbols

log = logging.getLogger(__name__)

MODEL_ID = "numind/NuExtract-v1.5"


class NuExtractor:
    """Loads NuExtract once, performs template-driven extraction on demand."""

    def __init__(self, device: str | None = None) -> None:
        if device is None:
            if torch.cuda.is_available():
                device = "cuda"
            elif torch.backends.mps.is_available():
                device = "mps"
            else:
                device = "cpu"
        self.device = device
        # bfloat16 halves the memory footprint vs float32 (~15GB -> ~7.6GB for
        # this 3.8B model), which matters a lot on RAM-constrained CPU hosts.
        # Override with NUEXTRACT_DTYPE=float32|bfloat16|float16 if needed.
        dtype_name = os.getenv("NUEXTRACT_DTYPE", "bfloat16")
        dtype = getattr(torch, dtype_name)
        log.info("Loading %s on %s (dtype=%s)", MODEL_ID, device, dtype_name)

        # No trust_remote_code: NuExtract's config.json has an auto_map pointing
        # at microsoft/Phi-3.5's vendored modeling_phi3.py, which crashes on
        # modern transformers (removed past_key_values.seen_tokens). Omitting the
        # flag makes transformers ignore auto_map and use its native Phi3 class.
        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
        # eager attention: flash-attention isn't available on CPU/Windows, and
        # Phi-3.5's sliding-window path requires it. eager is the safe fallback.
        self.model = (
            AutoModelForCausalLM.from_pretrained(
                MODEL_ID,
                dtype=dtype,
                low_cpu_mem_usage=True,
                attn_implementation="eager",
            )
            .to(device)
            .eval()
        )

    def extract(
        self,
        text: str,
        template: dict[str, Any],
        max_input_tokens: int = 10_000,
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

        enc = self.tokenizer(
            prompt,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=max_input_tokens,
        ).to(self.device)

        with torch.no_grad():
            out_ids = self.model.generate(
                **enc,
                max_new_tokens=max_new_tokens,
                do_sample=False,
                eos_token_id=self.tokenizer.eos_token_id,
                pad_token_id=self.tokenizer.pad_token_id
                or self.tokenizer.eos_token_id,
            )

        raw = self.tokenizer.batch_decode(out_ids, skip_special_tokens=True)[0]
        body = raw.split("<|output|>", 1)[-1].strip()

        try:
            return json.loads(body)
        except json.JSONDecodeError as exc:
            log.warning("Model produced non-JSON output: %s", exc)
            return {"_raw": body, "_parse_error": str(exc)}

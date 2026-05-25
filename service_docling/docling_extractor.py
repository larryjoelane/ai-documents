"""Thin wrapper around Docling's DocumentConverter.

Mirrors the shape of daveebbelaar/ai-cookbook's knowledge/docling/1-extraction.py
but exposes a class so the FastAPI app can hold a single converter instance
across requests (model load is expensive).
"""

from __future__ import annotations

import io
from typing import Any

from docling.datamodel.base_models import DocumentStream
from docling.document_converter import DocumentConverter


class DoclingExtractor:
    """Loads Docling models once, parses bytes on demand."""

    def __init__(self) -> None:
        self._converter = DocumentConverter()

    def parse(self, filename: str, data: bytes) -> dict[str, Any]:
        stream = DocumentStream(name=filename, stream=io.BytesIO(data))
        result = self._converter.convert(stream)
        doc = result.document

        return {
            "filename": filename,
            "markdown": doc.export_to_markdown(),
            "structured": doc.export_to_dict(),
            "page_count": len(doc.pages) if hasattr(doc, "pages") else None,
        }

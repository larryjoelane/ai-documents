# service_docling

Python FastAPI sidecar that parses PDFs (and DOCX, images, etc.) with
[Docling](https://github.com/DS4SD/docling) and returns clean Markdown +
structured JSON. MightyDocs (the browser app) calls this service over HTTP
when the user uploads a document; the returned Markdown is then fed into
the existing GLiNER pipeline.

Mirrors the structure of `knowledge/docling/1-extraction.py` from
[daveebbelaar/ai-cookbook](https://github.com/daveebbelaar/ai-cookbook).

## Endpoints

- `GET /health` &mdash; liveness/readiness probe.
- `POST /parse` &mdash; multipart upload (field name `file`). Returns:
  ```json
  {
    "filename": "binder.pdf",
    "markdown": "# INSURANCE BINDER ...",
    "structured": { "schema_name": "DoclingDocument", "...": "..." },
    "page_count": 1
  }
  ```

## Local setup (Windows PowerShell)

```powershell
cd service_docling
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app:app --reload --port 8000
```

First run downloads Docling's layout + table models (~500 MB). Subsequent
runs read from the local HuggingFace cache and start in seconds.

## Smoke test

```powershell
curl.exe -X POST http://localhost:8000/parse `
  -F "file=@..\sampledocs\binder-globex.pdf"
```

## Docker

```powershell
docker build -t mightydocs-docling .
docker run --rm -p 8000:8000 mightydocs-docling
```

The Docker image pre-warms the model cache at build time, so the first
request after `docker run` is fast.

## Environment

| Variable      | Default                  | Notes                                 |
|---------------|--------------------------|---------------------------------------|
| `CORS_ORIGIN` | `http://localhost:5173`  | Origin of the Vite dev server.        |
| `PORT`        | `8000`                   | Uvicorn listen port.                  |

## Using from MightyDocs (browser app)

The browser app has a **Parse with Docling** button next to **Upload PDF**.
Clicking it sends the chosen file to `POST /parse` on this service and pipes
the returned Markdown into the document-text box. To point the browser at a
non-default URL, set `VITE_DOCLING_URL` in the root project's `.env` (or
`.env.local`) and restart `npm run dev`:

```
VITE_DOCLING_URL=http://localhost:8000
```

If the service isn't running, the browser shows a clear "Could not reach
Docling service" error and the regular **Upload PDF** path (pdf.js) still
works.

## Notes

- The service is stateless &mdash; no DB, no auth. Run it behind a
  reverse proxy if exposed outside `localhost`.
- Docling can take 10&ndash;30s per page on CPU. GPU is automatically
  used if available (CUDA / MPS).
- For scanned PDFs, Docling falls back to EasyOCR. Quality varies.

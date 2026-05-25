# service_nuextract

Python FastAPI sidecar that turns text into structured JSON using
[`numind/NuExtract-v1.5`](https://huggingface.co/numind/NuExtract-v1.5),
a Phi-3.5-mini fine-tune purpose-built for template-driven extraction.

Paired with `service_docling`: MightyDocs parses a PDF with Docling, gets
back clean Markdown, then calls this service with the Markdown + an extraction
template to get back filled-in JSON.

## Endpoints

- `GET /health` &mdash; returns readiness + device (cpu/cuda/mps).
- `POST /extract` &mdash; JSON body:
  ```json
  {
    "text": "INSURANCE BINDER\nDate Issued: 05/03/2025\n...",
    "template": {
      "date_issued": "",
      "producer": { "name": "", "phone": "", "email": "" },
      "insurers": [ { "name": "", "naic_number": "" } ],
      "policy_numbers": []
    }
  }
  ```
  Returns:
  ```json
  { "result": { "date_issued": "05/03/2025", "producer": { ... }, ... } }
  ```

## Template format

Leaves must be empty `""` for single values or empty `[]` for lists. Nest
dicts to express structure. NuExtract extracts text **verbatim** &mdash; it
does not paraphrase or normalize. The template names also act as instructions
(`"policy_number"` will pull policy-number-shaped text).

## Local setup (Windows PowerShell)

```powershell
cd service_nuextract
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app:app --reload --port 8100
```

First run downloads ~3.8 GB of model weights to `~/.cache/huggingface/`.
Subsequent runs start in seconds.

## Smoke test

```powershell
$body = @'
{
  "text": "Invoice INV-2025-0042 issued by Acme Corporation to John Smith on March 14, 2025. Total: $1,249.50 due by April 14, 2025.",
  "template": {
    "invoice_number": "",
    "vendor": "",
    "customer": "",
    "issue_date": "",
    "due_date": "",
    "total_amount": ""
  }
}
'@
curl.exe -X POST http://localhost:8100/extract `
  -H "Content-Type: application/json" `
  -d $body
```

## Docker

```powershell
docker build -t mightydocs-nuextract .
docker run --rm -p 8100:8100 mightydocs-nuextract
```

The build pre-warms the HuggingFace cache, so the first request after
`docker run` is fast.

## Environment

| Variable      | Default                  | Notes                                 |
|---------------|--------------------------|---------------------------------------|
| `CORS_ORIGIN` | `http://localhost:5173`  | Origin of the Vite dev server.        |
| `PORT`        | `8100`                   | Uvicorn listen port (note: 8100, not 8000 like service_docling). |
| `NUEXTRACT_BACKEND` | `pytorch`          | `pytorch` (native Phi3) or `gguf` (4-bit llama.cpp). |
| `GGUF_REPO_ID` | `bartowski/NuExtract-v1.5-GGUF` | GGUF repo (gguf backend only). |
| `GGUF_FILENAME` | `NuExtract-v1.5-Q4_K_M.gguf` | GGUF file (gguf backend only). |
| `GGUF_N_CTX`  | `8192`                   | Context window for llama.cpp (gguf only). |
| `GGUF_N_THREADS` | `0`                   | CPU threads; 0 = auto (gguf only). |

## Backends: PyTorch vs GGUF (4-bit)

There are two inference backends, chosen at startup via `NUEXTRACT_BACKEND`:

- **`pytorch`** (default) — full-precision weights through transformers'
  native Phi3 class. ~8 GB RAM, slow on CPU (tens of seconds to minutes).
- **`gguf`** — a 4-bit quantized model (`Q4_K_M`, ~2.4 GB) run through
  llama.cpp. Much smaller memory footprint and noticeably faster on CPU.
  Slight quality tradeoff from quantization, usually negligible for
  template extraction.

To use the GGUF backend:

```powershell
pip install llama-cpp-python          # one-time; builds a native wheel
$env:NUEXTRACT_BACKEND = "gguf"
uvicorn app:app --port 8100
```

First run downloads the ~2.4 GB GGUF to the HuggingFace cache. The
`/extract` API, prompt format, and templates are identical across both
backends &mdash; only speed/memory differ.

## Using from MightyDocs (browser app)

The browser app has an **Extract JSON** button and a schema textarea. Pick a
template from the dropdown (insurance / invoice / contract / id / receipt /
other), tweak the JSON if needed, then click Extract. The app posts the
document text + the schema to `POST /extract` on this service and renders the
returned JSON.

To point the browser at a non-default URL, set `VITE_NUEXTRACT_URL` in the
root project's `.env` (or `.env.local`) and restart `npm run dev`:

```
VITE_NUEXTRACT_URL=http://localhost:8100
```

If the service isn't running, the JSON pane shows a clear "Could not reach
NuExtract service" error. The Docling parsing flow still works independently.

## Notes

- **GPU strongly recommended.** On CPU, expect 30&ndash;120s per extraction.
  CUDA: ~2&ndash;5s. MPS (Apple Silicon): ~5&ndash;10s.
- Stateless: no DB, no auth. Run behind a reverse proxy if exposed.
- Model produces text verbatim from input &mdash; no normalization, no
  inference about meaning. If a field isn't present in the text, the model
  returns empty.
- Multilingual: handles EN/FR/ES/DE/PT/IT input text.

FROM python:3.11-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        git \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Warm the model cache at build time so first request is fast.
RUN python -c "from transformers import AutoTokenizer, AutoModelForCausalLM; \
    import torch; \
    AutoTokenizer.from_pretrained('numind/NuExtract-v1.5', trust_remote_code=True); \
    AutoModelForCausalLM.from_pretrained('numind/NuExtract-v1.5', torch_dtype=torch.float32, trust_remote_code=False)"

COPY . .

ENV PORT=8100
EXPOSE 8100

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8100"]

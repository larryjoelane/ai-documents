import { pipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/all-MiniLM-L6-v2";

class EmbeddingPipeline {
  static task = "feature-extraction";
  static instance = null;

  static async getInstance(progress_callback = null) {
    this.instance ??= pipeline(this.task, MODEL_ID, {
      dtype: "fp32",
      progress_callback,
    });
    return this.instance;
  }
}

async function embed(extractor, text) {
  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}

function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

self.addEventListener("message", async (event) => {
  const { text, candidates } = event.data;

  try {
    const extractor = await EmbeddingPipeline.getInstance((x) => {
      self.postMessage(x);
    });

    self.postMessage({ status: "ready" });

    const docVec = await embed(extractor, text.slice(0, 2000));

    const scores = {};
    for (const { type, description } of candidates) {
      const candVec = await embed(extractor, description);
      scores[type] = cosine(docVec, candVec);
    }

    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const docType = ranked[0][0];

    self.postMessage({
      status: "complete",
      docType,
      scores,
    });
  } catch (err) {
    self.postMessage({
      status: "error",
      message: err?.message ?? String(err),
    });
  }
});

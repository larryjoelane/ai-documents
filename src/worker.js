import { Gliner } from "gliner";
import { ContextAttacher } from "./context";

const MODEL_REPO = "onnx-community/gliner_small-v2.1";
const MODEL_URL = `https://huggingface.co/${MODEL_REPO}/resolve/main/onnx/model_quantized.onnx`;

const contextAttacher = new ContextAttacher();

class DocumentExtractionPipeline {
  static instance = null;

  static async getInstance() {
    if (this.instance) return this.instance;

    self.postMessage({ status: "initiate", file: "model_quantized.onnx" });

    const gliner = new Gliner({
      tokenizerPath: MODEL_REPO,
      onnxSettings: {
        modelPath: MODEL_URL,
        executionProvider: "wasm",
      },
      transformersSettings: {
        allowLocalModels: false,
        useBrowserCache: true,
      },
      maxWidth: 12,
      modelType: "span-level",
    });

    await gliner.initialize();

    self.postMessage({ status: "done", file: "model_quantized.onnx" });
    self.postMessage({ status: "ready" });

    this.instance = gliner;
    return this.instance;
  }
}

function groupByLabel(entities) {
  const grouped = {};
  for (const e of entities) {
    (grouped[e.label] ??= []).push({
      value: e.spanText,
      context: e.context ?? "",
      score: e.score,
      start: e.start,
      end: e.end,
    });
  }
  return grouped;
}

function mergeByHighestScore(allEntities) {
  const bestBySpan = new Map();
  for (const e of allEntities) {
    const key = `${e.start}:${e.end}`;
    const prev = bestBySpan.get(key);
    if (!prev || e.score > prev.score) bestBySpan.set(key, e);
  }
  return [...bestBySpan.values()].sort((a, b) => a.start - b.start);
}

function normalize(s) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function dropLabelEchoes(entities) {
  return entities.filter((e) => normalize(e.spanText) !== normalize(e.label));
}

self.addEventListener("message", async (event) => {
  const { text, labelGroups, threshold = 0.5 } = event.data;

  try {
    const gliner = await DocumentExtractionPipeline.getInstance();

    const groups = (labelGroups ?? []).filter((g) => g.length > 0);
    if (groups.length === 0) {
      self.postMessage({
        status: "error",
        message: "No label groups supplied.",
      });
      return;
    }

    const allEntities = [];
    for (let i = 0; i < groups.length; i++) {
      const labels = groups[i];
      self.postMessage({
        status: "pass",
        index: i + 1,
        total: groups.length,
        labels,
      });
      const results = await gliner.inference({
        texts: [text],
        entities: labels,
        threshold,
        flatNer: false,
        multiLabel: false,
      });
      for (const e of results[0] ?? []) allEntities.push(e);
    }

    const merged = mergeByHighestScore(allEntities);
    const filtered = dropLabelEchoes(merged);
    const withContext = contextAttacher.attach(text, filtered);

    self.postMessage({
      status: "complete",
      output: groupByLabel(withContext),
      entities: withContext,
    });
  } catch (err) {
    self.postMessage({
      status: "error",
      message: err?.message ?? String(err),
    });
  }
});

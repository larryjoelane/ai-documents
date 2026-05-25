import { pipeline, TextStreamer } from "@huggingface/transformers";

const MODEL_ID = "onnx-community/Qwen2.5-0.5B-Instruct";

const DOC_TYPES = ["insurance", "invoice", "contract", "id", "receipt", "other"];

const LABEL_PRESETS = {
  insurance: [
    "insurance company, named insured, certificate holder, additional insured, insurance broker",
    "policy number, NAIC number, coverage type, endorsement form",
    "effective date, expiration date, dollar amount, deductible amount",
  ],
  invoice: [
    "vendor name, customer name, billing address, shipping address",
    "invoice number, purchase order number, line item description",
    "invoice date, due date, dollar amount, tax amount",
  ],
  contract: [
    "party name, counterparty name, signatory name, governing law",
    "contract number, agreement type, termination clause",
    "effective date, expiration date, renewal date, dollar amount",
  ],
  id: [
    "person name, issuing authority, document type",
    "document number, identification number",
    "date of birth, issue date, expiration date, address",
  ],
  receipt: [
    "merchant name, store location, payment method",
    "transaction number, line item description",
    "transaction date, dollar amount, tax amount",
  ],
  other: [
    "person name, organization name, location, address",
    "identification number, reference number",
    "date, dollar amount, phone number, email address",
  ],
};

class LabelSuggestionPipeline {
  static task = "text-generation";
  static instance = null;

  static async getInstance(progress_callback = null) {
    this.instance ??= pipeline(this.task, MODEL_ID, {
      dtype: "q4",
      progress_callback,
    });
    return this.instance;
  }
}

function pickType(generated) {
  const t = generated.toLowerCase();
  for (const type of DOC_TYPES) {
    if (t.includes(type)) return type;
  }
  return "other";
}

self.addEventListener("message", async (event) => {
  const { text } = event.data;

  try {
    const generator = await LabelSuggestionPipeline.getInstance((x) => {
      self.postMessage(x);
    });

    self.postMessage({ status: "ready" });

    const snippet = text.slice(0, 600);

    const sysMsg =
      `You classify documents. Respond with EXACTLY one word from this list: ` +
      DOC_TYPES.join(", ") +
      `. No other words, no punctuation, no explanation.`;

    const userMsg = `Classify this document:\n\n${snippet}\n\nAnswer with one word.`;

    const prompt =
      `<|im_start|>system\n${sysMsg}<|im_end|>\n` +
      `<|im_start|>user\n${userMsg}<|im_end|>\n` +
      `<|im_start|>assistant\n`;

    self.postMessage({ status: "stream", chunk: "", tokens: 0 });

    let streamed = "";
    let tokenCount = 0;
    const streamer = new TextStreamer(generator.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (chunk) => {
        streamed += chunk;
        self.postMessage({
          status: "stream",
          chunk,
          tokens: tokenCount,
          streamed,
        });
      },
      token_callback_function: () => {
        tokenCount++;
        self.postMessage({ status: "stream", tokens: tokenCount, streamed });
      },
    });

    await generator(prompt, {
      max_new_tokens: 8,
      do_sample: false,
      streamer,
    });

    const docType = pickType(streamed);
    const labelsText = LABEL_PRESETS[docType].join("\n| ");

    self.postMessage({
      status: "complete",
      labelsText,
      docType,
      raw: streamed,
    });
  } catch (err) {
    self.postMessage({
      status: "error",
      message: err?.message ?? String(err),
    });
  }
});

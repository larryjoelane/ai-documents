const DEFAULT_URL = "http://localhost:8100";

function endpoint() {
  return (import.meta.env.VITE_NUEXTRACT_URL ?? DEFAULT_URL).replace(/\/$/, "");
}

export async function extractWithNuExtract(text, template, onStatus) {
  const url = `${endpoint()}/extract`;
  onStatus?.("Sending to NuExtract...");

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, template }),
    });
  } catch (err) {
    throw new Error(
      `Could not reach NuExtract service at ${endpoint()}. Is it running? (${err.message})`,
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`NuExtract service returned ${response.status}: ${body}`);
  }

  onStatus?.("Parsing response...");
  const data = await response.json();
  return data.result;
}

export async function checkNuExtractHealth() {
  try {
    const res = await fetch(`${endpoint()}/health`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

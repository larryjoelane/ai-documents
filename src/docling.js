const DEFAULT_URL = "http://localhost:8000";

function endpoint() {
  return (import.meta.env.VITE_DOCLING_URL ?? DEFAULT_URL).replace(/\/$/, "");
}

export async function parseWithDocling(file, onStatus) {
  const url = `${endpoint()}/parse`;
  onStatus?.(`Uploading ${file.name} to Docling...`);

  const form = new FormData();
  form.append("file", file);

  let response;
  try {
    response = await fetch(url, { method: "POST", body: form });
  } catch (err) {
    throw new Error(
      `Could not reach Docling service at ${endpoint()}. Is it running? (${err.message})`,
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Docling service returned ${response.status}: ${body}`);
  }

  onStatus?.(`Parsing ${file.name}...`);
  const data = await response.json();

  return {
    markdown: data.markdown ?? "",
    structured: data.structured ?? null,
    pageCount: data.page_count ?? null,
  };
}

export async function checkDoclingHealth() {
  try {
    const res = await fetch(`${endpoint()}/health`);
    if (!res.ok) return false;
    const body = await res.json();
    return body.ready === "True" || body.ready === true;
  } catch {
    return false;
  }
}

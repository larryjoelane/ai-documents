import { useRef, useState } from 'react'
import './App.css'

import { extractTextFromPdf } from "./pdf";
import { parseWithDocling } from "./docling";
import { extractWithNuExtract } from "./nuextract";
import { TEMPLATES, TEMPLATE_TYPES, templateForType } from "./templates";

const SAMPLE_TEXT =
  "Invoice INV-2025-0042 issued by Acme Corporation to John Smith on March 14, 2025. Total: $1,249.50 due by April 14, 2025.";

const DEFAULT_TEMPLATE_TYPE = "insurance";
const DEFAULT_SCHEMA = JSON.stringify(TEMPLATES[DEFAULT_TEMPLATE_TYPE], null, 2);

function App() {
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [schemaText, setSchemaText] = useState(DEFAULT_SCHEMA);
  const [templateType, setTemplateType] = useState(DEFAULT_TEMPLATE_TYPE);
  const [output, setOutput] = useState(null);
  const [error, setError] = useState(null);
  const [pdfStatus, setPdfStatus] = useState(null);
  const [extractStatus, setExtractStatus] = useState(null);

  const fileInput = useRef(null);
  const doclingInput = useRef(null);

  const onPdfChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setPdfStatus(`Reading ${file.name}...`);
    try {
      const text = await extractTextFromPdf(file, ({ page, total }) =>
        setPdfStatus(`Reading ${file.name} — page ${page}/${total}`),
      );
      if (!text) {
        setError(
          "No text found in PDF. It may be a scanned/image-only document (OCR needed).",
        );
      } else {
        setInput(text);
      }
    } catch (err) {
      setError(`PDF read failed: ${err?.message ?? err}`);
    } finally {
      setPdfStatus(null);
    }
  };

  const onDoclingChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setPdfStatus(`Sending ${file.name} to Docling...`);
    try {
      const { markdown, pageCount } = await parseWithDocling(file, (msg) =>
        setPdfStatus(msg),
      );
      if (!markdown.trim()) {
        setError(
          "Docling returned no text. The document may be empty or unsupported.",
        );
      } else {
        setInput(markdown);
        setPdfStatus(
          `Parsed ${file.name}${pageCount ? ` (${pageCount} page${pageCount === 1 ? "" : "s"})` : ""}`,
        );
        setTimeout(() => setPdfStatus(null), 2500);
        return;
      }
    } catch (err) {
      setError(err?.message ?? String(err));
    }
    setPdfStatus(null);
  };

  const applyTemplate = (type) => {
    setTemplateType(type);
    setSchemaText(JSON.stringify(templateForType(type), null, 2));
  };

  const extract = async () => {
    if (!input.trim()) {
      setError("Add document text first.");
      return;
    }

    let template;
    try {
      template = JSON.parse(schemaText);
    } catch (err) {
      setError(`Schema is not valid JSON: ${err.message}`);
      return;
    }

    setError(null);
    setOutput(null);
    setExtractStatus("Sending to NuExtract...");
    try {
      const result = await extractWithNuExtract(input, template, (msg) =>
        setExtractStatus(msg),
      );
      setOutput(result);
    } catch (err) {
      setError(err?.message ?? String(err));
    } finally {
      setExtractStatus(null);
    }
  };

  return (
    <>
      <h1>MightyDocs</h1>
      <h2>Document &rarr; JSON (Docling + NuExtract)</h2>

      <div className='container'>
        <div className='textbox-container' style={{ flexDirection: 'column', gap: '0.75em' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75em' }}>
            <label style={{ fontSize: '0.85em', opacity: 0.8 }}>
              Document text
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5em' }}>
              {pdfStatus && (
                <span style={{ fontSize: '0.8em', opacity: 0.7 }}>{pdfStatus}</span>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="application/pdf"
                style={{ display: 'none' }}
                onChange={onPdfChosen}
              />
              <input
                ref={doclingInput}
                type="file"
                accept="application/pdf,.docx,.pptx,.xlsx,.html,.md,image/*"
                style={{ display: 'none' }}
                onChange={onDoclingChosen}
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={!!pdfStatus}
              >
                Upload PDF
              </button>
              <button
                type="button"
                onClick={() => doclingInput.current?.click()}
                disabled={!!pdfStatus}
                title="Send to local Docling service for layout-aware parsing"
              >
                Parse with Docling
              </button>
            </div>
          </div>
          <textarea
            value={input}
            rows={10}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste document text here, or click Upload PDF / Parse with Docling..."
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75em' }}>
            <label style={{ fontSize: '0.85em', opacity: 0.8 }}>
              Extraction schema (NuExtract template — empty &quot;&quot; or [] leaves)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5em' }}>
              <select
                value={templateType}
                onChange={(e) => applyTemplate(e.target.value)}
              >
                {TEMPLATE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            value={schemaText}
            rows={12}
            onChange={(e) => setSchemaText(e.target.value)}
            placeholder='{ "field_name": "" }'
            style={{ fontFamily: 'monospace', fontSize: '0.85em' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75em', justifyContent: 'space-between' }}>
            <label style={{ fontSize: '0.85em', opacity: 0.8 }}>
              Extracted JSON
            </label>
            {extractStatus && (
              <span style={{ fontSize: '0.8em', opacity: 0.7 }}>{extractStatus}</span>
            )}
          </div>
          <pre
            style={{
              textAlign: 'left',
              background: '#1e1e1e',
              color: '#d4d4d4',
              padding: '1em',
              borderRadius: '4px',
              minHeight: '8em',
              overflow: 'auto',
              margin: 0,
            }}
          >
            {error
              ? `// error: ${error}`
              : output
              ? JSON.stringify(output, null, 2)
              : '// JSON output will appear here'}
          </pre>
        </div>
      </div>

      <button
        disabled={!!extractStatus || !input.trim()}
        onClick={extract}
      >
        Extract JSON
      </button>
    </>
  )
}

export default App

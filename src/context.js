/**
 * Attaches surrounding-text "context" to extracted entities by scanning
 * backwards from each entity's start position for a header-like phrase
 * (e.g. "Each Occurrence:" before "$2,000,000").
 */
export class ContextAttacher {
  constructor(options = {}) {
    this.lookbackChars = options.lookbackChars ?? 80;
    this.maxHeaderWords = options.maxHeaderWords ?? 6;
  }

  /**
   * Returns a new array of entities, each with a `context` string field
   * (empty string if no header was found).
   */
  attach(text, entities) {
    return entities.map((entity) => ({
      ...entity,
      context: this.findContext(text, entity.start),
    }));
  }

  /**
   * Scan backwards from `start` looking for the nearest header.
   * A "header" is a short phrase ending in `:` (or all-caps line + value).
   */
  findContext(text, start) {
    const windowStart = Math.max(0, start - this.lookbackChars);
    const window = text.slice(windowStart, start);

    const colonHeader = this.findColonHeader(window);
    if (colonHeader) return colonHeader;

    const allCapsHeader = this.findAllCapsHeader(window);
    if (allCapsHeader) return allCapsHeader;

    return "";
  }

  /**
   * Look for the rightmost `Header:` pattern within the window.
   * Headers are 1-N Title Case or Capitalized words ending in a colon.
   */
  findColonHeader(window) {
    const lastColon = window.lastIndexOf(":");
    if (lastColon === -1) return "";

    const beforeColon = window.slice(0, lastColon).trimEnd();
    const words = beforeColon.split(/\s+/).slice(-this.maxHeaderWords);

    const headerWords = [];
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i];
      if (this.isHeaderWord(w)) {
        headerWords.unshift(w);
      } else {
        break;
      }
    }

    return headerWords.join(" ");
  }

  /**
   * Fallback: look for an ALL-CAPS line preceding the value
   * (common in insurance docs: "CERTIFICATE HOLDER" then a name).
   */
  findAllCapsHeader(window) {
    const lines = window.split(/\n+/).map((line) => line.trim()).filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (this.isAllCapsHeader(line)) return line;
    }
    return "";
  }

  isHeaderWord(word) {
    if (!word) return false;
    const clean = word.replace(/[.,;]$/, "");
    if (clean.length < 1 || clean.length > 30) return false;
    return /^[A-Z][a-zA-Z0-9'/-]*$/.test(clean) || /^[A-Z0-9'/-]+$/.test(clean);
  }

  isAllCapsHeader(line) {
    if (line.length < 3 || line.length > 60) return false;
    const letters = line.replace(/[^A-Za-z]/g, "");
    if (letters.length < 3) return false;
    return letters === letters.toUpperCase();
  }
}

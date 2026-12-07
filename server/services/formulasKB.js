const fs = require('fs');
const path = require('path');
const config = require('../config/config');

/**
 * Formulas.md knowledge base.
 *
 * - Loads aptitude_maker/markitdown/formulas.md at server start.
 * - Watches the file and reloads on change.
 * - Splits by headings (#, ##, ###), keeping the topic path as metadata.
 * - Keeps LaTeX/math blocks intact (never splits inside $$...$$).
 * - Returns the full document as context when it fits comfortably; otherwise
 *   retrieves the top 4-6 most relevant chunks via simple term scoring.
 *
 * FORMULAS_MD_PATH defaults to ./aptitude_maker/markitdown/formulas.md
 * relative to the project root (server/..).
 */

const DEFAULT_FORMULAS_PATH = path.join(__dirname, '..', '..', 'markitdown', 'formulas.md');
const formulasPath = process.env.FORMULAS_MD_PATH || DEFAULT_FORMULAS_PATH;

// If the whole document fits comfortably in the model's context, send it all.
// Otherwise fall back to top-K retrieval.
const MAX_CONTEXT_CHARS = 120000;

let _cached = { text: '', sections: [], mtime: null, loaded: false, error: null };

function readFormulas() {
  const text = fs.readFileSync(formulasPath, 'utf8');
  return text;
}

/**
 * Split by headings (#, ##, ###). Keep the topic path as metadata. Never
 * split inside $$...$$ LaTeX blocks.
 */
function splitIntoSections(text) {
  const sections = [];
  // Protect LaTeX blocks: temporarily replace $$...$$ with placeholders so
  // heading detection inside math is ignored.
  const placeholders = [];
  const protectedText = text.replace(/\$\$[\s\S]*?\$\$/g, (match) => {
    const id = `__LATEX_${placeholders.length}__`;
    placeholders.push({ id, match });
    return id;
  });

  const lines = protectedText.split('\n');
  let current = { heading: null, level: 0, path: [], lines: [] };

  const pushCurrent = () => {
    const body = current.lines.join('\n').trim();
    if (body) {
      sections.push({ ...current, body });
    }
  };

  // Markdown headings (#, ##, ###) and numbered topic headers ("4. Percentage",
  // "PART A: ..."). Numbered headers are treated as level-3 sections.
  const numberedHeaderRegex = /^(PART\s+[A-Z]\s*[:\-]?\s*.*|(\d{1,2})\.\s+[A-Z][^\n]{2,60})\s*$/;
  for (const line of lines) {
    let m = line.match(/^(#{1,3})\s+(.+)$/);
    let level;
    let heading;
    if (m) {
      level = m[1].length;
      heading = m[2].trim();
    } else if (numberedHeaderRegex.test(line.trim())) {
      level = 3;
      heading = line.trim();
    } else {
      m = null;
    }
    if (m || numberedHeaderRegex.test(line.trim())) {
      pushCurrent();
      // Path = ancestors at shallower levels + this heading.
      const path = current.path.slice(0, level - 1);
      path.push(heading);
      current = { heading, level, path, lines: [line] };
    } else {
      current.lines.push(line);
    }
  }
  pushCurrent();

  // Restore LaTeX blocks in section bodies and headings.
  for (const section of sections) {
    let body = section.body;
    for (const { id, match } of placeholders) {
      body = body.split(id).join(match);
    }
    section.body = body;
    let heading = section.heading;
    for (const { id, match } of placeholders) {
      heading = heading.split(id).join(match);
    }
    section.heading = heading;
  }
  return sections;
}

function normalizeTerm(t) {
  return t.toLowerCase().replace(/[^a-z0-9+]/g, ' ');
}

function tokenize(text) {
  return normalizeTerm(text).split(/\s+/).filter(Boolean);
}

function scoreSection(section, queryTokens) {
  const text = ((section.heading || '') + ' ' + section.body).toLowerCase();
  let score = 0;
  for (const tok of queryTokens) {
    if (text.includes(tok)) score += 1;
  }
  // Boost exact heading matches.
  if (queryTokens.some((tok) => section.heading && section.heading.toLowerCase().includes(tok))) {
    score += 3;
  }
  return score;
}

/**
 * Retrieve the top K most relevant sections for a query. Used only when the
 * full document is too large to send as context.
 */
function retrieveTopSections(query, topK = 6) {
  const sections = _cached.sections;
  if (!sections.length) return [];
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return sections.slice(0, topK);
  const scored = sections.map((s) => ({ section: s, score: scoreSection(s, queryTokens) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.section);
}

function loadFormulas() {
  try {
    const text = readFormulas();
    const mtime = fs.statSync(formulasPath).mtimeMs;
    _cached = {
      text,
      sections: splitIntoSections(text),
      mtime,
      loaded: true,
      error: null,
    };
    console.log(`[formulasKB] Loaded ${_cached.sections.length} sections from ${formulasPath}`);
    return _cached;
  } catch (err) {
    _cached = { text: '', sections: [], mtime: null, loaded: false, error: err.message };
    console.error(`[formulasKB] Failed to load ${formulasPath}: ${err.message}`);
    return _cached;
  }
}

/**
 * Get the context string to send to the model. Sends the full document when
 * it fits comfortably; otherwise returns top-K retrieved sections joined.
 */
function getContext(query) {
  if (!_cached.loaded) return '';
  if (_cached.text.length <= MAX_CONTEXT_CHARS) {
    return _cached.text;
  }
  const sections = retrieveTopSections(query, 6);
  return sections.map((s) => `## ${s.heading}\n${s.body}`).join('\n\n');
}

function getSectionCount() {
  return _cached.sections.length;
}

function isLoaded() {
  return _cached.loaded;
}

function getError() {
  return _cached.error;
}

/**
 * Watch formulas.md and reload on change. Safe to call multiple times.
 */
function watchFormulas(onChange) {
  try {
    fs.watch(formulasPath, { persistent: false }, (eventType) => {
      if (eventType === 'change' || eventType === 'rename') {
        // Small debounce: re-read after the write settles.
        setTimeout(() => {
          loadFormulas();
          if (onChange) onChange();
        }, 300);
      }
    });
  } catch (err) {
    console.error(`[formulasKB] Watch failed: ${err.message}`);
  }
}

module.exports = {
  formulasPath,
  loadFormulas,
  getContext,
  getSectionCount,
  isLoaded,
  getError,
  watchFormulas,
  splitIntoSections,
};

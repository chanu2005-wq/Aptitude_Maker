const config = require('../config/config');

/**
 * Error categories for AI provider failures.
 */
const ErrorCategory = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  CORS_ERROR: 'CORS_ERROR',
  API_KEY_ERROR: 'API_KEY_ERROR',
  INVALID_MODEL: 'INVALID_MODEL',
  RATE_LIMIT: 'RATE_LIMIT',
  PROVIDER_ERROR: 'PROVIDER_ERROR',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  SERVER_ERROR: 'SERVER_ERROR',
};

/**
 * Categorize an error from the AI provider or the fetch layer.
 * Returns { category, message, retryable }.
 */
function categorizeError(err, resStatus = null) {
  // Network-level fetch failures (TypeError: Failed to fetch, etc.)
  if (!resStatus && err && err.message) {
    const msg = err.message.toLowerCase();
    if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('econnrefused')) {
      return { category: ErrorCategory.NETWORK_ERROR, message: 'Network error — unable to reach the AI provider.', retryable: true };
    }
    if (msg.includes('cors')) {
      return { category: ErrorCategory.CORS_ERROR, message: 'CORS error — cross-origin request blocked.', retryable: false };
    }
    if (err.name === 'AbortError' || err.code === 'ETIMEDOUT' || err.name === 'TimeoutError') {
      return { category: ErrorCategory.REQUEST_TIMEOUT, message: 'Request timed out.', retryable: true };
    }
  }

  // HTTP status-based categorization
  switch (resStatus) {
    case 400:
      return { category: ErrorCategory.INVALID_MODEL, message: 'Invalid request to the AI provider.', retryable: false };
    case 401:
    case 403:
      return { category: ErrorCategory.API_KEY_ERROR, message: 'Invalid or missing API key.', retryable: false };
    case 429:
      return { category: ErrorCategory.RATE_LIMIT, message: 'AI provider rate limit exceeded. Please wait.', retryable: true };
    case 502:
    case 503:
    case 504:
      return { category: ErrorCategory.PROVIDER_ERROR, message: 'AI provider temporarily unavailable.', retryable: true };
    case 500:
      return { category: ErrorCategory.SERVER_ERROR, message: 'AI provider server error.', retryable: true };
    default:
      if (resStatus) {
        return { category: ErrorCategory.PROVIDER_ERROR, message: `AI provider error (HTTP ${resStatus}).`, retryable: true };
      }
      return { category: ErrorCategory.SERVER_ERROR, message: err.message || 'Unknown AI provider error.', retryable: false };
  }
}

/**
 * Gemini REST client (backend-only). GEMINI_API_KEY is never sent to the
 * browser. The model name comes ONLY from config.gemini.model (GEMINI_MODEL
 * env var) — it is never hardcoded here.
 *
 * Endpoints used:
 *   GET  {baseUrl}/models?key={key}            — model discovery (startup check)
 *   POST {baseUrl}/models/{model}:streamGenerateContent?key={key}  — SSE stream
 *
 * On failure the client returns { success: false, error, status, category }
 * so the caller can fall back to formulas.md keyword matching instead of crashing.
 */

const MODELS_ENDPOINT = (baseUrl, key) =>
  `${baseUrl.replace(/\/$/, '')}/models?key=${encodeURIComponent(key)}`;

const STREAM_ENDPOINT = (baseUrl, model, key) =>
  `${baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(model)}:streamGenerateContent?key=${encodeURIComponent(key)}`;

const JSON_ENDPOINT = (baseUrl, model, key) =>
  `${baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

let _cachedAvailableModels = null; // { models: string[], checkedAt }

const isConfigured = () => Boolean(config.gemini.apiKey);

/**
 * Discover available models for the configured API key. Used at startup to
 * validate GEMINI_MODEL. Never throws: returns { success, models, error }.
 */
async function listAvailableModels() {
  if (!isConfigured()) {
    return { success: false, models: [], error: 'GEMINI_API_KEY not configured' };
  }
  try {
    const res = await fetch(MODELS_ENDPOINT(config.gemini.baseUrl, config.gemini.apiKey), {
      signal: AbortSignal.timeout(config.gemini.timeoutMs),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { success: false, models: [], error: `models list HTTP ${res.status}: ${text}` };
    }
    const data = await res.json();
    const models = (data.models || []).map((m) => m.name).filter(Boolean);
    _cachedAvailableModels = { models, checkedAt: Date.now() };
    return { success: true, models };
  } catch (err) {
    return { success: false, models: [], error: err.message || 'models list request failed' };
  }
}

/**
 * Return the names of available "flash"-family models, for the startup hint.
 */
function flashModels(models) {
  return (models || []).filter((m) => /flash/i.test(m));
}

/**
 * Check whether GEMINI_MODEL is available to the key. Returns
 * { available, models, error }.
 */
async function isModelAvailable(model = config.gemini.model) {
  const discovery = await listAvailableModels();
  if (!discovery.success) {
    return { available: false, models: [], error: discovery.error };
  }
  // Gemini model names look like "models/gemini-3.6-flash"; match by suffix too.
  const available = discovery.models.some(
    (m) => m === model || m === `models/${model}` || m.endsWith(`/${model}`)
  );
  return { available, models: discovery.models };
}

/**
 * Non-streaming JSON generation via Gemini. Uses responseMimeType application/json
 * with an optional responseSchema. Returns { success, data, error, status, category }.
 * The model name comes ONLY from config.gemini.model (GEMINI_MODEL).
 */
async function generateJsonContent(
  contents,
  { systemInstruction, responseSchema, onChunk }
) {
  if (!isConfigured()) {
    return { success: false, error: 'GEMINI_API_KEY not configured', status: 401, category: ErrorCategory.API_KEY_ERROR };
  }

  const requestContents = [];
  requestContents.push(...contents);

  const generationConfig = {
    temperature: config.gemini.temperature,
    maxOutputTokens: config.gemini.maxOutputTokens,
    responseMimeType: 'application/json',
  };
  if (responseSchema) generationConfig.responseSchema = responseSchema;

  // systemInstruction must be a separate top-level field, NOT role: 'system' in contents.
  const body = { contents: requestContents, generationConfig };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const startTime = Date.now();
  try {
    const res = await fetch(JSON_ENDPOINT(config.gemini.baseUrl, config.gemini.model, config.gemini.apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(config.gemini.timeoutMs),
      body: JSON.stringify(body),
    });

    const duration = Date.now() - startTime;

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const cat = categorizeError(null, res.status);
      console.error(`[gemini] generateContent HTTP ${res.status} in ${duration}ms — ${cat.category}: ${text.substring(0, 200)}`);
      return { success: false, error: cat.message, status: res.status, category: cat.category, retryable: cat.retryable };
    }

    const data = await res.json();
    const cand = data.candidates?.[0];
    const text = cand?.content?.parts?.[0]?.text || '';
    if (!text) {
      console.error(`[gemini] generateContent empty content in ${duration}ms`);
      return { success: false, error: 'Gemini returned empty content', status: 502, category: ErrorCategory.INVALID_RESPONSE };
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { _raw: text };
    }
    console.log(`[gemini] generateContent success in ${duration}ms`);
    return { success: true, data: parsed };
  } catch (err) {
    const duration = Date.now() - startTime;
    const cat = categorizeError(err);
    console.error(`[gemini] generateContent failed in ${duration}ms — ${cat.category}: ${err.message}`);
    return {
      success: false,
      error: cat.message,
      status: err.code === 'ETIMEDOUT' || err.name === 'TimeoutError' ? 504 : 502,
      category: cat.category,
      retryable: cat.retryable,
    };
  }
}

/**
 * Stream-generate content via Gemini SSE. Yields text chunks via onChunk and
 * resolves with the assembled text. Returns { success, text, error, status, category }.
 */
async function streamGenerateContent(
  contents,
  { systemInstruction, onChunk }
) {
  if (!isConfigured()) {
    return { success: false, error: 'GEMINI_API_KEY not configured', status: 401, category: ErrorCategory.API_KEY_ERROR };
  }

  const requestContents = [];
  requestContents.push(...contents);

  const body = {
    contents: requestContents,
    generationConfig: {
      temperature: config.gemini.temperature,
      maxOutputTokens: config.gemini.maxOutputTokens,
    },
  };
  // systemInstruction must be a separate top-level field, NOT role: 'system' in contents.
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const startTime = Date.now();
  let accumulated = '';
  try {
    const res = await fetch(STREAM_ENDPOINT(config.gemini.baseUrl, config.gemini.model, config.gemini.apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(config.gemini.timeoutMs),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const duration = Date.now() - startTime;
      const cat = categorizeError(null, res.status);
      console.error(`[gemini] stream HTTP ${res.status} in ${duration}ms — ${cat.category}: ${text.substring(0, 200)}`);
      return {
        success: false,
        error: cat.message,
        status: res.status,
        category: cat.category,
        retryable: cat.retryable,
      };
    }

    if (!res.body) {
      const duration = Date.now() - startTime;
      console.error(`[gemini] stream no body in ${duration}ms`);
      return { success: false, error: 'Gemini API returned no body', status: 502, category: ErrorCategory.INVALID_RESPONSE };
    }

    // The Gemini streamGenerateContent endpoint returns a JSON array stream
    // (content-type: application/json), NOT SSE with "data:" prefixes.
    // Each array element is a candidate update with text deltas.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let raw = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) raw += decoder.decode(value, { stream: true });
    }

    let accumulated = '';
    try {
      // Parse the full JSON array of candidate updates.
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr) {
          const delta = item?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (delta) {
            accumulated += delta;
            if (onChunk) onChunk(delta);
          }
        }
      }
    } catch {
      // If the raw text is not valid JSON array, try to extract text from
      // individual candidate objects using a regex fallback.
      const textMatches = raw.match(/"text"\s*:\s*"([^"]*)"/g);
      if (textMatches) {
        for (const m of textMatches) {
          const delta = m.replace(/^"text"\s*:\s*"/, '').replace(/"$/, '');
          if (delta) {
            accumulated += delta;
            if (onChunk) onChunk(delta);
          }
        }
      }
    }

    const duration = Date.now() - startTime;
    console.log(`[gemini] stream success in ${duration}ms (${accumulated.length} chars)`);
    return { success: true, text: accumulated };
  } catch (err) {
    const duration = Date.now() - startTime;
    const cat = categorizeError(err);
    console.error(`[gemini] stream failed in ${duration}ms — ${cat.category}: ${err.message}`);
    return {
      success: false,
      error: cat.message,
      status: err.code === 'ETIMEDOUT' || err.name === 'TimeoutError' ? 504 : 502,
      category: cat.category,
      retryable: cat.retryable,
    };
  }
}

module.exports = {
  ErrorCategory,
  categorizeError,
  isConfigured,
  listAvailableModels,
  flashModels,
  isModelAvailable,
  generateJsonContent,
  streamGenerateContent,
  modelName: () => config.gemini.model,
};

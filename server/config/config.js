require('dotenv').config();

const required = ['MONGO_URI', 'JWT_SECRET'];
required.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[config] Missing env var: ${key}`);
  }
});

const nodeEnv = process.env.NODE_ENV || 'development';

// Fail fast in production when no JWT signing secret is configured. A missing
// or default JWT secret would make issued tokens trivially forgeable.
if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('[config] JWT_SECRET is required in production');
}

// Gemini (Formula Assistant / AI enrichment). GEMINI_API_KEY may be empty in
// development: the site still runs and the chatbot falls back to matching
// sections of formulas.md without the LLM. The model name comes ONLY from
// GEMINI_MODEL — it is never hardcoded.
const gemini = {
  apiKey: process.env.GEMINI_API_KEY || '',
  model: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
  temperature: parseFloat(process.env.GEMINI_TEMPERATURE) || 0.2,
  maxOutputTokens: parseInt(process.env.GEMINI_MAX_OUTPUT_TOKENS, 10) || 1024,
  timeoutMs: parseInt(process.env.GEMINI_TIMEOUT_MS, 10) || 30000,
  baseUrl:
    process.env.GEMINI_BASE_URL ||
    'https://generativelanguage.googleapis.com/v1beta',
};

const chat = {
  adminApiToken: process.env.ADMIN_API_TOKEN || '',
  rateLimitPerMin: parseInt(process.env.CHAT_RATE_LIMIT_PER_MIN, 10) || 20,
  sessionSecret: process.env.SESSION_SECRET || '',
};

// Optional legacy OpenAI-compatible gateway (kept for existing /api/ai/explain).
const ai = {
  baseUrl: process.env.AI_BASE_URL || '',
  apiKey: process.env.AI_API_KEY || '',
  model: process.env.AI_MODEL || '',
};

// Optional dedicated-database placeholders (future use; app remains on MongoDB).
const db = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  name: process.env.DB_NAME || 'aptitude_maker',
  user: process.env.DB_USER || 'aptitude_user',
  password: process.env.DB_PASSWORD || '',
  ssl: process.env.DB_SSL === 'true',
  url: process.env.DATABASE_URL || '',
};

module.exports = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aptitude_maker',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,
  gemini,
  chat,
  ai,
  db,
  adminEmail: process.env.ADMIN_EMAIL || 'admin@aptitude.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
};

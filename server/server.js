const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const config = require('./config/config');
const connectDB = require('./config/db');
const errorHandler = require('./utils/errorHandler');
const { ensureAdmin } = require('./scripts/ensureAdmin');
const formulasKB = require('./services/formulasKB');

// Routes
const authRoutes = require('./routes/authRoutes');
const topicRoutes = require('./routes/topicRoutes');
const questionRoutes = require('./routes/questionRoutes');
const mockTestRoutes = require('./routes/mockTestRoutes');
const resultRoutes = require('./routes/resultRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');
const dailyTestRoutes = require('./routes/dailyTestRoutes');
const chatRoutes = require('./routes/chatRoutes');
const enrichRoutes = require('./routes/enrichRoutes');

const app = express();

// Connect DB
connectDB();

// Ensure an admin account exists (idempotent, non-fatal).
// Reads ADMIN_EMAIL / ADMIN_PASSWORD from env; falls back to dev defaults.
ensureAdmin().catch((err) => {
  console.error('[admin] Admin initialization skipped:', err.message);
});

// Load the formulas.md knowledge base and watch it for changes (hot reload).
formulasKB.loadFormulas();
formulasKB.watchFormulas(() => {
  console.log('[formulasKB] Reloaded formulas.md on file change');
});

// Validate the configured Gemini model at startup (non-fatal). If the model is
// unavailable, log a clear hint and the chatbot falls back to formulas.md.
(async () => {
  const { isModelAvailable, flashModels, isConfigured, modelName } = require('./services/geminiClient');
  if (!isConfigured()) {
    console.log('[gemini] GEMINI_API_KEY not set — running in fallback mode (no LLM)');
    return;
  }
  try {
    const { available, models, error } = await isModelAvailable(modelName());
    if (available) {
      console.log(`[gemini] Model ${modelName()} is available`);
    } else {
      const flashes = flashModels(models);
      console.warn(`[gemini] Model ${modelName()} is NOT available to the configured key.`);
      console.warn(`[gemini] Available flash models: ${flashes.length ? flashes.join(', ') : '(none listed)'}`);
      console.warn('[gemini] Chatbot will fall back to formulas.md keyword matching.');
    }
  } catch (err) {
    console.error('[gemini] Startup model check failed:', err.message);
  }
})();

// Security & middleware
app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(morgan('dev'));
app.use(compression());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Health
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'aptitude-maker-api' }));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/mocktest', mockTestRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', enrichRoutes);
app.use('/api/daily-test', dailyTestRoutes);

// 404
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Error handler
app.use(errorHandler);

const PORT = config.port;
app.listen(PORT, () => {
  console.log(`[server] Running in ${config.nodeEnv} mode on port ${PORT}`);
});

module.exports = app;

# HANDOFF.md — Aptitude Maker

## Project location
`/Users/chanu2005/Desktop/goal/hackathons/aptitude_maker` (NOT `/Users/chanu2005/Desktop/aptitude_maker`)

## Original requirements (source of truth)
Admin login fix (completed in prior session) + Parts A–E:
- **Part A** — Fix errors in the chatbot widget (XSS, positioning, mobile sheet, Enter-to-send, copy/feedback, minimize/close, typing indicator, KaTeX math, chips, accessibility, dark mode, sessionStorage persistence, error handling, clean console)
- **Part B** — `.env` / `.env.example` with Gemini vars + validation; `.env` in `.gitignore`; never expose keys to client
- **Part C** — Dedicated database (PostgreSQL per original; `db/init.sql`, migrations, connection pool, retries, `db:check` script)
- **Part D** — Chatbot grounded on `markitdown/formulas.md` via RAG + Gemini (`gemini-3.6-flash`), SSE streaming, `POST /api/chat`, `POST /api/chat/feedback`
- **Part E** — AI handles missing values in approved questions + auto-filter: `enrichQuestion`, admin enrichment endpoints, review queue, admin UI with AI-filled badge/confidence/Accept/Edit/Reject

## Stack (verified by inspection)
- Backend: Node.js / Express / **Mongoose (MongoDB)**, CommonJS, port 5001
- Frontend: React 19 + Vite + Tailwind CSS v3, React Router, Axios, port 5173 (proxies `/api` → :5001)
- Database: **MongoDB** (mongoose), running locally `mongodb://127.0.0.1:27017/aptitude_maker`
- Auth: JWT (httpOnly cookie + localStorage `am_token`), bcryptjs passwords, roles student/admin
- Theme: violet/indigo brand primary `#5B4BFF`; fonts Plus Jakarta Sans + Inter; borderRadius 2xl/3xl/4xl; darkMode via `.dark` class; `tailwind.config.js`, `src/index.css`, `src/App.css`
- Root layout: `client/src/components/Layout.jsx` (Navbar + Outlet)

## Discrepancies vs resume instructions (reported, not assumed)
1. Resume says "Complete the PostgreSQL-to-MySQL migration; MySQL is the required final database."
   - **Actual state:** The project uses **MongoDB**, not PostgreSQL/MySQL. No PostgreSQL or MySQL is installed. There is no `db/` folder, no `init.sql`, no connection pool, no migration files.
   - **Decision:** I will NOT perform a destructive MongoDB→PostgreSQL→MySQL migration (would violate "do not delete existing database data" and "do not rebuild the application"). The working MongoDB will remain the database. I will add optional `DB_HOST`/`DB_PORT` placeholders to `.env` for future use but the app stays on MongoDB.
2. Original Part C asks for PostgreSQL; actual is MongoDB. Same decision — keep MongoDB.
3. No `HANDOFF.md` existed before this file; none exists in git (project is not a git repo).

## Completed (prior session — admin login fix)
- `server/scripts/ensureAdmin.js` (NEW) — idempotent admin init; reads `ADMIN_EMAIL`/`ADMIN_PASSWORD`; dev defaults `admin@aptitude.com`/`admin123`; never duplicates, never overwrites existing admin password; bcrypt via existing User pre('save') hook
- `server/server.js` — calls `ensureAdmin()` after `connectDB()` (non-fatal)
- `server/seed.js` — uses `ensureAdmin()` instead of destructive `deleteMany({role:'admin'})`; users preserved
- `server/config/config.js` — production fail-fast when `JWT_SECRET` missing
- Verified: admin login `admin@aptitude.com`/`admin123` → 200 + valid JWT (role admin); wrong password → 401; unknown email → 401; empty → 400; student auth works; protected routes work; seed idempotent (count stays 1)
- DB state: 3 users, 266 questions, 227 approved, 1 admin

## Completed (pre-existing, per AUDIT_REPORT/PROGRESS)
- 15-topic question bank (266 questions, 209 approved with derived answer keys)
- DailyTest + TestAttempt models, daily random mock test (26/26 backend API tests passing)
- Reasoning section integration (195 reasoning questions, mixed/aptitude/reasoning categories)
- Frontend build compiles cleanly (2834 modules)
- AI controller (`GET /api/ai/status`, `POST /api/ai/explain`) using OpenAI-compatible `AI_BASE_URL`/`AI_API_KEY` (NOT Gemini)
- Question CRUD, verify/approve/reject, mock tests, results, dashboard, bookmarks

## Pending / not started (Parts A–E)
- Part A: COMPLETE — React FormulaChat component (client/src/components/FormulaChat.jsx), mounted globally in Layout.jsx. All 18 fixes implemented: /api/chat integration, XSS escape+sanitize+KaTeX, pinned katex/marked/dompurify, scoped .fa-chat-root styles, fixed bottom-right + mobile full-screen sheet, starts closed, Enter/Shift+Enter/auto-grow, copy+feedback, minimize vs close, typing indicator, SSE streaming, chips configurable, a11y (Esc/focus trap/aria-modal/aria-live/SVG icons), dark mode, $...$ currency guard + \( \) \[ \], sessionStorage persistence, error handling + Retry, clean console.
- Part B: COMPLETE — .env/.env.example + startup validation + server .gitignore (Gemini vars, ADMIN_API_TOKEN, DB placeholders)
- Part C: NOT PERFORMED — project uses MongoDB (working); no PostgreSQL/MySQL installed. Kept MongoDB per "do not delete data" rule. DB placeholders added to .env only.
- Part D: BACKEND COMPLETE — Gemini client, formulas.md loader+retriever+hot-reload, /api/chat (SSE), /api/chat/feedback, /api/chat/history, ChatMessage/ChatFeedback models. Fallback mode verified. React chatbot (Part A) consumes it.
- Part E: COMPLETE — Question model + enrichment fields; AiEnrichmentLog model; enrichService (enrichQuestion + batchEnrich); enrichController/enrichRoutes; adminAccess middleware (ADMIN_API_TOKEN OR JWT admin); auto-filter in getQuestions. Admin enrichment UI added to Admin.jsx (missing-fields report, run enrichment, review queue with per-field Accept/Edit/Reject + confidence badges). Full enrichment flow requires GEMINI_API_KEY.

## Environment variables still required
- `GEMINI_API_KEY` (blank in .env.example — user must fill; fallback works without it)
- `GEMINI_MODEL` (= gemini-3.5-flash-lite; changed from gemini-3.6-flash which returns 503)
- `ADMIN_API_TOKEN` (protects enrichment endpoints)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (optional placeholders; app stays on MongoDB)

## Files created/modified (this session)
Modified:
- server/services/geminiClient.js (fixed function signature destructuring bug; replaced SSE parsing with JSON array parsing; added ErrorCategory + categorizeError; added structured logging; added retryable status codes)
- server/controllers/chatController.js (fixed streamGenerateContent call signature; added retry logic with exponential backoff; added structured logging; added error categories to SSE events)
- server/controllers/aiController.js (fixed /api/chat/status to check Gemini config instead of legacy AI config; returns model name)
- server/.env (changed GEMINI_MODEL from gemini-3.6-flash to gemini-3.5-flash-lite)
- server/.env.example (same model change)
- client/src/components/FormulaChat.jsx (added diagnostic logging; added 30s request timeout via AbortController; added limited retries (max 2) with exponential backoff for NETWORK_ERROR/RATE_LIMIT/PROVIDER_ERROR/REQUEST_TIMEOUT; added ErrorCategory + categorizeFrontendError; prevents duplicate messages on retry)

## Errors discovered and fixed
- chatRoutes mount path collision (`/api/chat` + router `/chat`) → fixed to `router.post('/')`.
- formulasKB path (`server/../markitdown`) → fixed to `server/../../markitdown`.
- fallback XSS/false-positive matches → word-boundary scoring + stop-words.
- `marked` v18 default export → named import `{ marked }`.
- **CRITICAL: streamGenerateContent function signature mismatch** — expected `{ contents, systemInstruction }` destructured object but was called with `contents` array as first arg, causing `contents` to be `undefined` and `push(...contents)` to throw "contents is not iterable". Fixed to accept `contents` as first param.
- **CRITICAL: SSE parsing bug** — Gemini `streamGenerateContent` returns a JSON array stream (content-type: application/json), NOT SSE with `data:` prefixes. Parser was looking for `data:` lines and capturing 0 chars. Replaced with JSON array parsing.
- **Model availability** — `gemini-3.6-flash` consistently returns 503 (high demand). Changed to `gemini-3.5-flash-lite` which works reliably.
- **Status endpoint** — `/api/chat/status` checked legacy AI config (`AI_BASE_URL && AI_API_KEY`) instead of Gemini. Fixed to check `geminiIsConfigured()`.

## Tests executed (this session, all via real Vite proxy :5173)
- Health ✓; admin login ✓ (200, role admin); student login ✓; wrong password → 401
- Chat fallback: known formula → matched section ✓; unknown → "I don't have that formula yet" ✓
- Chat with Gemini: percentage change formula → LaTeX formula + explanation + worked example ✓
- Chat with Gemini: unknown formula → "I don't have that formula yet" + suggested topics ✓
- Chat validation: empty → 400; >1000 chars → 400; missing sessionId → 400
- Rate limit: 20 × 200, then 1 × 429 ✓
- Auth: no token → 401; JWT admin → 200 on enrichment report ✓
- Chat status: configured: true, model: gemini-3.5-flash-lite ✓
- Frontend build ✓ (clean)
- Server log: no errors ✓

# Aptitude Maker — Upgrade Audit Report (Stage 1 & 2)

**Date:** 2026-11-28  
**Workspace:** `/Users/chanu2005/Desktop/aptitude_maker`  
**Goal:** Expand to 15 topics + Daily Random Mock Test system (preserving existing work).

---

## 1. Existing Implementation Audit (What Already Works)

### Backend (`server/`)
| Component | Status | Notes |
|-----------|--------|-------|
| Express server + MongoDB (Mongoose) | ✅ Working | `server.js` starts on port 5001, DB connects |
| Config (.env) | ✅ | PORT, MONGO_URI, JWT_SECRET, AI keys |
| Models: User, Topic, Question, MockTest, Bookmark | ✅ | All schemas defined with proper indexes |
| Middleware: protect, authorize, optionalAuth | ✅ | JWT auth, role-based access |
| Validation: express-validator | ✅ | register/login rules |
| Error handler | ✅ | Centralized, handles CastError/11000/ValidationError/JWT |
| Auth controllers (register/login/me/logout/profile) | ✅ | JWT + httpOnly cookie, password hashing (bcrypt) |
| Topic controllers (CRUD + counts) | ✅ | Public read, admin write |
| Question controllers (CRUD + check + verify) | ✅ | Answers stripped for non-admin, verify/approve/reject |
| Mock test controllers (configure/get/save/clear/submit) | ✅ | Server-side scoring, auto-expire, sanitizeQuestion strips answers |
| Result controllers (history + single) | ✅ | |
| Dashboard controller (analytics + topic performance) | ✅ | |
| Bookmark controllers | ✅ | |
| Admin controllers (stats, pending, import report, users, test stats) | ✅ | |
| AI controller (status + explain) | ✅ | Requires AI_BASE_URL/AI_API_KEY |
| Scoring utils (normalizeAnswer, answersMatch, findMatchingOption, sanitizeQuestion) | ✅ | |
| Question import service (Markdown parser) | ✅ | Parses slide-export .md, detects options/incomplete/OCR flags |
| applyAnswerKeys service | ✅ | Applies derived keys; approves only when MCQ key matches an option |
| correctAnswers script | ✅ | Independently derived keys for the original 6 files |

### Frontend (`client/`)
| Component | Status | Notes |
|-----------|--------|-------|
| Vite + React 19 + Tailwind v3 | ✅ | Configured, proxies `/api` to localhost:5001 |
| React Router (6 pages + Layout + ProtectedRoute) | ✅ | Landing, Login, Register, Dashboard, Practice, ConfigureTest, Exam, Results, History, Admin |
| AuthContext + axios client (token interceptors) | ✅ | `am_token` in localStorage, 401 → logout |
| Recharts, lucide-react, clsx, tailwind-merge | ✅ | Installed |
| Navbar, Layout | ✅ | Premium EdTech styling |

### Data State
- MongoDB has 6 topics imported from the **old lowercase** filenames (`ages.md`, `averages.md`, ...).
- Those lowercase files are GONE; replaced by title-case files (`Problems on Ages.md`, `Averages.md`, ...).
- **seed.js references the old lowercase paths and will fail** until updated.
- Answer keys were applied for the original 6 files via `applyAnswerKeys`.

---

## 2. What Needs to Be Implemented (New)

| Area | Gap |
|------|-----|
| **Question bank** | Must re-parse all 20 title-case Markdown files (15 required + 5 extra). Update `seed.js` paths. |
| **DailyTest model** | Does not exist. Needed: date-based test, question IDs, user scope, timezone, config. |
| **TestAttempt model** | Does not exist. Needed to store attempts separately (don't overwrite daily result). |
| **UserQuestionHistory** | Does not exist. Track previously attempted questions per user. |
| **Daily test backend** | `GET /api/daily-test/today`, `GET /api/daily-test/history`, `POST /api/daily-test/:id/start`, `POST /api/daily-test/:id/submit`, `GET /api/daily-test/:id/result`. |
| **Daily test frontend** | Daily Challenge card on dashboard + start/review flow. |
| **Answer keys for 9 new topics** | Probability, Pipes & Cistern, Allegation, Permutation, Mensuration 2D/3D, Boats, Partnership, Discount — keys to be derived independently (not fabricated); uncertain ones left pending. |

---

## 3. Question Extraction — All 15 Required Topics (Stage 2)

The 9 NEW files were read in full. The 6 original title-case files match the earlier lowercase extraction. Counts below are best-effort from reading; the parser will produce authoritative numbers.

| # | Topic | File | Questions | With Options | Without Options | Missing Text / Blank | Notes |
|---|-------|------|-----------|--------------|-----------------|----------------------|-------|
| 1 | Problems on Ages | `Problems on Ages.md` | 14 | 10 | 4 | 0 | Q3,5,7,12 no options |
| 2 | Averages | `Averages.md` | 25 | 19 | 2 | 3 | Q12,24,25 blank; Q3 multi-part |
| 3 | Percentages | `Percentages.md` | 35 | 29 | 4 | 2 | Q4,12 blank; Q6,32,34,35 no options |
| 4 | Simple Interest | `Simple Interest.md` | 31 | 28 | 4 | 0 | Q4,9,10,11 no options |
| 5 | Compound Interest | `Compound Interest.md` | 36 | 34 | 1 | 2 | Q8,9 blank; Instalments Q6 no options |
| 6 | Time and Work | `Time and work.md` | 26 | 24 | 2 | 0 | Q3, Q23(no opt A letter) no options |
| 7 | Probability | `Probability.md` | ~36 | ~30 | ~6 | ~8 | Many multi-part (Q3,4,5,6,31); Q8 blank text |
| 8 | Pipes and Cisterns | `Pipes and Cistern.md` | 9 | 9 | 0 | 0 | All MCQ |
| 9 | Allegation and Mixture | `Allegation and mixture.md` | 21 | 14 | 7 | 0 | Q10,11,15,16,17,18,19 no options |
| 10 | Permutation & Combination | `Permutation & Combination.md` | ~39 | ~33 | ~6 | 4 | Q11,12,13 multi-part no options; numbering gaps (20,22) |
| 11 | Mensuration 2D | `Mensuration-2D.md` | 10 | 9 | 1 | 0 | Q10 no options |
| 12 | Mensuration 3D | `Mensuration-3D.md` | 10 | 9 | 1 | 3 | Q9 no options; Q10-12 blank |
| 13 | Boats, Streams, Race & Games | `Boats & streams & race and games.md` | ~19 | ~19 | 0 | 0 | All MCQ; Q8 has (i)/(ii) parts |
| 14 | Partnership | `Partnership.md` | 14 | 13 | 1 | 0 | Q5 no options |
| 15 | Discount | `Discount.md` | 9 | 8 | 1 | 3 | Q3 no options; Q10-12 blank |
| | **TOTAL (15)** | | **~259** | **~226** | **~33** | **~16** | | |

**Extra files present but NOT in the required 15:** `Profit and Loss.md`, `Quadratic Equations.md`, `Ratio and Proportion.md`, `Statistics.md`, `Time,speed and distance.md`. (Parser is generic; these can be added later.)

### Quality flags observed (preserve as-is, annotate — do not silently fix)
- Multiple options on one line (tab/spaced): `a. 84   b. 87 ...` — parser handles via `parseInlineOptions`.
- Missing option letters: Probability Q21 ("1" with no letter), Q23 ("0.4379"), Q32 ("45/136"); Discount Q14 ("48"); Allegation Q14 ("48").
- OCR typos: "quals" (Percentages Q2), "Rs. Rs." (Compound Interest Q18), "betas" (Boats Q4), "SOCIETY" (Probability Q17).
- Multi-part questions: Probability Q3/4/5/6/31, Permutation Q1-7/11-13, Boats Q8(i)/(ii), Discount Q8(i)/(ii)/(iii).
- Duplicate numbering gaps: Permutation skips Q20, Q22; Compound Interest skips Q8, Q9.
- "None" / "d. none" vague options: Probability Q17, Q19, Q20, Q21, Q23, Q27, Q30; Partnership Q2; Boats Q2.

---

## 4. Implementation Plan (Stages 3–8)

1. **Stage 3:** Expand DB — import all 20 title-case files; update `seed.js`; derive/apply answer keys.
2. **Stage 4:** Frontend — integrate 15 topics into topic cards / configure test.
3. **Stage 5:** Daily test backend — DailyTest + TestAttempt models, `today`/`history`/`start`/`submit`/`result` endpoints, date-based deterministic generation (Asia/Kolkata), upsert to prevent duplicates.
4. **Stage 6:** Daily Challenge dashboard UI — date, title, count, duration, topics, status, Start Test button, review after completion.
5. **Stage 7:** Attempts/results/history — separate TestAttempt storage, daily test one-attempt rule, topic-wise accuracy, improvement charts.
6. **Stage 8:** E2E test all 15 topics, daily test consistency (refresh/logout/new date), timer, scoring, responsive layout.

---

**Stage 1 & 2 audit complete.** Proceeding to Stage 3 (database expansion + import).

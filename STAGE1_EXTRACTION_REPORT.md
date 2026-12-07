# Stage 1 — Question Extraction Report
**Source:** Six Markdown files in `/markitdown/`  
**Date:** 2026-11-27  
**Status:** Primary source of truth for the question bank. No answer keys exist in source files.

---

## 1. Source File Inventory

| File | Topic | Location | Slide Markers |
|------|-------|----------|---------------|
| `ages.md` | Problems on Ages | markitdown/ages.md | `<!-- Slide number: N -->` |
| `averages.md` | Averages | markitdown/averages.md | `<!-- Slide number: N -->` |
| `compoundinterest.md` | Compound Interest | markitdown/compoundinterest.md | `<!-- Slide number: N -->` |
| `percentages.md` | Percentages | markitdown/percentages.md | `<!-- Slide number: N -->` |
| `simpleinterest.md` | Simple Interest | markitdown/simpleinterest.md | `<!-- Slide number: N -->` |
| `timework.md` | Time and Work | markitdown/timework.md | `<!-- Slide number: N -->` |

All files are slide-export Markdown with embedded image references (`PictureN.jpg`) that carry no question data. Date stamps and page numbers appear as slide artifacts and are not part of questions.

---

## 2. Per-File Question Inventory

### A. ages.md — Problems on Ages
- **Total questions with text:** 14 (numbered 1–14)
- **Questions WITH options:** Q1, Q2, Q4, Q6, Q8, Q9, Q10, Q11, Q13, Q14 (10)
- **Questions WITHOUT options (INCOMPLETE):** Q3, Q5, Q7, Q12 (4)
- **Correct answer indicators in source:** NONE
- **Answer key:** Must be derived/verified independently

| # | Question Text Present | Options | Notes |
|---|----------------------|---------|-------|
| 1 | Yes | a–d | |
| 2 | Yes | a–d (indented) | |
| 3 | Yes | **NONE** | Solvable (man's age derivable) but no options |
| 4 | Yes | A–D | |
| 5 | Yes | **NONE** | |
| 6 | Yes | A–D | |
| 7 | Yes | **NONE** | |
| 8 | Yes | A–D | |
| 9 | Yes | A–D | |
| 10 | Yes | A–D | |
| 11 | Yes | A–D | |
| 12 | Yes | **NONE** | |
| 13 | Yes | A–D | |
| 14 | Yes | a–d (indented) | |

**Flags:** Q3, Q5, Q7, Q12 missing options → available as numerical-answer type only, or flagged for review.

---

### B. averages.md — Averages
- **Total numbered questions:** 25 (numbered 1–25)
- **Questions WITH text + options:** Q1, Q2, Q4, Q5, Q6, Q7, Q8, Q9, Q10, Q11, Q13, Q14, Q15, Q16, Q17, Q18, Q19, Q20, Q23 (19)
- **Q3:** Multi-part sub-question (i–iv), no main options
- **Questions WITH text, WITHOUT options:** Q21, Q22 (2)
- **Questions MISSING question text (blank slide):** Q12, Q24, Q25 (3)
- **Correct answer indicators in source:** NONE
- **Duplicate option values:** Q23 options C and D both "124.6"

| # | Status | Notes |
|---|--------|-------|
| 1 | ✓ text + options | |
| 2 | ✓ text + options | |
| 3 | ⚠ multi-part, no options | 4 sub-parts (increase/decrease/multiply/divide by 3) |
| 4 | ✓ text + options | |
| 5 | ✓ text + options | |
| 6 | ✓ text + options | |
| 7 | ✓ text + options | |
| 8 | ✓ text + options | |
| 9 | ✓ text + options | |
| 10 | ✓ text + options | |
| 11 | ✓ text + options (a–d) | |
| 12 | ✗ MISSING text | Blank slide (slide 14) |
| 13 | ✓ text + options | |
| 14 | ✓ text + options | |
| 15 | ✓ text + options | |
| 16 | ✓ text + options | |
| 17 | ✓ text + options | |
| 18 | ✓ text + options | |
| 19 | ✓ text + options | |
| 20 | ✓ text + options | |
| 21 | ⚠ text, NO options | Missing steps value |
| 22 | ⚠ text, NO options | |
| 23 | ✓ text + options | C & D duplicate value 124.6 |
| 24 | ✗ MISSING text | Blank slide |
| 25 | ✗ MISSING text | "Thank You" slide only |

**Flags:** Q12, Q24, Q25 have no question text → EXCLUDE (cannot be used). Q21, Q22 missing options → numerical-answer only or review. Q3 is multi-part → treat as one conceptual question or split.

---

### C. compoundinterest.md — Compound Interest
- **Main section:** Q1–Q30
- **Instalments section:** Q1–Q6 (separate sub-topic, same file)
- **Total numbered items:** 36
- **Questions WITH text + options:** 34
- **Numbering GAP (missing Q8, Q9):** Main section jumps Q7 → Q10. Q8 and Q9 have NO question text.
- **Questions WITHOUT options:** Instalments Q6 (1)
- **Correct answer indicators in source:** NONE
- **OCR typo:** Q18 "Rs. Rs. 8000" (doubled currency prefix)

| # | Status | Notes |
|---|--------|-------|
| 1–7 | ✓ text + options | |
| 8 | ✗ MISSING | Numbering gap |
| 9 | ✗ MISSING | Numbering gap |
| 10–15 | ✓ text + options | |
| 16–30 | ✓ text + options | |
| Instalments 1–5 | ✓ text + options | |
| Instalments 6 | ⚠ text, NO options | Missing options |

**Flags:** Q8, Q9 missing → EXCLUDE. Instalments Q6 missing options → numerical-answer or review. Q18 OCR typo to preserve as-is (flagged).

---

### D. percentages.md — Percentages
- **Total numbered questions:** 35 (numbered 1–35)
- **Questions WITH text + options:** Q1, Q2, Q3, Q5, Q7, Q8, Q9, Q10, Q11, Q13, Q14, Q15, Q16, Q17, Q18, Q19, Q20, Q21, Q22, Q23, Q24, Q25, Q26, Q27, Q28, Q29, Q30, Q31, Q33 (29)
- **Questions WITH text, WITHOUT options:** Q6, Q32, Q34, Q35 (4)
- **Questions MISSING question text (blank slide):** Q4, Q12 (2)
- **Correct answer indicators in source:** NONE
- **OCR/quality issues:**
  - Q1: Option A lacks letter ("11 5/9" with no "a.")
  - Q2: "p is quals to" typo; options B=230, C=765 implausible (suspected OCR error)
  - Q33: No options present? Wait — Q33 has options ✓ (rechecked: Q33 "The population..." has a–d options)
  - Correction: Q32 missing options; Q33 has options.

| # | Status | Notes |
|---|--------|-------|
| 1 | ⚠ text + options | Opt A missing letter |
| 2 | ⚠ text + options | Typos; implausible options |
| 3 | ✓ text + options | |
| 4 | ✗ MISSING text | Blank slide (slide 7) |
| 5 | ✓ text + options | |
| 6 | ⚠ text, NO options | |
| 7–11 | ✓ text + options | |
| 12 | ✗ MISSING text | Blank slide (slide 15) |
| 13–31 | ✓ text + options | |
| 32 | ⚠ text, NO options | |
| 33 | ✓ text + options | |
| 34 | ⚠ text, NO options | |
| 35 | ⚠ text, NO options | |

**Flags:** Q4, Q12 missing text → EXCLUDE. Q6, Q32, Q34, Q35 missing options → numerical-answer or review.

---

### E. simpleinterest.md — Simple Interest
- **Main section:** Q1–Q26
- **Installments section:** Q1–Q5 (sub-topic)
- **Total numbered items:** 31
- **Questions WITH text + options:** Q1, Q2, Q3, Q5, Q6, Q7, Q8, Q12–Q26 (23)
- **Questions WITHOUT options:** Q4, Q9, Q10, Q11 (4)
- **Correct answer indicators in source:** NONE
- **Installments numbering:** duplicates main Q1–Q5 numbering (treat as separate sub-topic with its own sequence)
- **OCR issues:**
  - Q1: Option A lacks letter ("1000" with no "a.")
  - Q14: Option A lacks letter ("13%"); "4 1/2years" typo
  - Instalments Q4 option D: "367450" (suspected OCR error, likely 36745.0)

| # | Status | Notes |
|---|--------|-------|
| 1 | ⚠ text + options | Opt A missing letter |
| 2–3 | ✓ text + options | |
| 4 | ⚠ text, NO options | |
| 5–8 | ✓ text + options | |
| 9 | ⚠ text, NO options | |
| 10 | ⚠ text, NO options | |
| 11 | ⚠ text, NO options | |
| 12–26 | ✓ text + options | |
| Instalments 1–5 | ✓ text + options | Q4 opt D suspect OCR |

**Flags:** Q4, Q9, Q10, Q11 missing options → numerical-answer or review.

---

### F. timework.md — Time and Work
- **Total numbered questions:** 26 (numbered 1–26)
- **Questions WITH text + options:** Q1, Q2, Q4, Q5, Q6, Q7, Q8, Q9, Q10, Q11, Q12, Q13, Q14, Q15, Q16, Q17, Q18, Q19, Q20, Q21, Q22, Q24, Q25, Q26 (24)
- **Questions WITHOUT options:** Q3, Q23 (2)
- **Correct answer indicators in source:** NONE
- **OCR issues:**
  - Q1: Option A "a) 4 days" (lowercase) — fine
  - Q23: Option A lacks letter ("22 days" with no "a.")
  - Q22: option "d. none" (vague)
  - Q26: option "c.18 3/7 days"

| # | Status | Notes |
|---|--------|-------|
| 1–2 | ✓ text + options | |
| 3 | ⚠ text, NO options | |
| 4–22 | ✓ text + options | |
| 23 | ⚠ text + options | Opt A missing letter |
| 24–26 | ✓ text + options | |

**Flags:** Q3 missing options → numerical-answer or review.

---

## 3. Aggregate Counts

| Topic | Questions w/ text | w/ options | w/o options | Missing text | Usable MCQ (verified pending) |
|-------|-------------------|------------|-------------|--------------|-------------------------------|
| Problems on Ages | 14 | 10 | 4 | 0 | 10 |
| Averages | 25 | 19 | 2 | 3 | 19 |
| Compound Interest | 30 (+6 instalments) | 34 | 1 | 2 (Q8,Q9) | 34 |
| Percentages | 35 | 29 | 4 | 2 (Q4,Q12) | 29 |
| Simple Interest | 26 (+5 instalments) | 28 | 4 | 0 | 28 |
| Time and Work | 26 | 24 | 2 | 0 | 24 |
| **TOTAL** | **156** | **144** | **17** | **7** | **144** |

- **Total readable questions:** 156
- **Questions with complete MCQ options:** 144 (immediately usable for MCQ tests, pending answer-key verification)
- **Questions missing options (numerical-answer candidates):** 17
- **Questions with missing text (EXCLUDE):** 7
- **Answer keys in source:** 0 — all must be derived and verified independently

---

## 4. Questions Requiring Manual Review / Flagged

### Exclude from question bank (missing question text):
- averages.md Q12, Q24, Q25
- compoundinterest.md Q8, Q9
- percentages.md Q4, Q12

### Missing options (numerical-answer type or review):
- ages.md Q3, Q5, Q7, Q12
- averages.md Q21, Q22
- compoundinterest.md Instalments Q6
- percentages.md Q6, Q32, Q34, Q35
- simpleinterest.md Q4, Q9, Q10, Q11
- timework.md Q3

### OCR / data-quality flags (preserve as-is, annotate):
- compoundinterest.md Q18: "Rs. Rs. 8000"
- percentages.md Q1: option A missing letter; Q2: implausible options (230, 765), "quals" typo
- simpleinterest.md Q1: option A missing letter; Q14: option A missing letter, "4 1/2years"; Instalments Q4 opt D "367450"
- timework.md Q23: option A missing letter; Q22: option "none"
- averages.md Q23: options C and D both 124.6

---

## 5. Answer-Key Requirement

**No source file contains correct answers.** Per project rules:
- Answer keys must be generated and verified independently before questions are available for tests.
- Never fabricate answers — derive mathematically, flag low-confidence items.
- Questions whose correct answer cannot be established confidently → `verificationStatus: "pending_review"` and excluded from live tests until approved.

### Recommended verification workflow (Stage 4):
1. Backend import service parses each `.md` into Question documents with `verificationStatus: "pending"`.
2. Admin verifies each question: confirms text, options, and solves/derives `correctAnswer`.
3. Only `verificationStatus: "approved"` questions are eligible for mock tests.
4. Import report generated per file (see Admin Dashboard requirements).

---

## 6. Subtopic Classification (from source headings)

- **Compound Interest** → main section + "Instalments" subtopic
- **Simple Interest** → main section + "Installments" subtopic
- All others: single topic, no subtopic heading in source

---

## 7. Traceability Fields to Preserve

For every imported Question document:
- `sourceFile`: original filename (e.g., "ages.md")
- `sourceQuestionNumber`: original number (e.g., "1", "Instalments-1")
- `sourceSlide`: slide number where found
- `topic`: e.g., "Problems on Ages"
- `subtopic`: where available (e.g., "Instalments")

---

**Stage 1 complete.** Ready to proceed to Stage 2 (architecture, schemas, API contracts).

#!/usr/bin/env python3
"""
One-time parser for reasoning.md -> reasoning_questions.json
Outputs structured questions matching the existing Mongoose schema.
"""

import re, json

md_path = "markitdown/reasoning.md"
with open(md_path, "r", encoding="utf8", errors="replace") as f:
    content = f.read()

# Remove form-feed and similar PDF artefacts, normalize
content = content.replace("\x0c", " ").replace("\r", "")
content = re.sub(r"\n{3,}", "\n\n", content)  # collapse 3+ blank lines
lines = content.split("\n")

# ---- HELPER FUNCTIONS ----
def normalize_option_text(text):
    """Strip A)/B)/1) prefixes and clean up"""
    t = text.strip()
    t = re.sub(r"^[0-9]+\)\s*", "", t)
    t = re.sub(r"^[a-z]\)\s*", "", t, flags=re.IGNORECASE)
    t = re.sub(r"^[A-Z]\)\s*", "", t)
    t = t.strip()
    return t


def extract_topic_from_text(text):
    """Extract [Topic Name] from text.
    Preferred: last [Topic] at end of text.
    Fallback: last [Topic] anywhere (excluding artefacts).
    """
    m = re.search(r"\[([^\]]+)\]$", text)
    if m:
        return m.group(1).strip()
    m = re.search(r"\[([^\]]+)\]", text)
    if m:
        excluded = {"HCL", "TCS", "Infosys", "Accenture", "Capgemini", "Cognizant",
                    "MASTERY GUIDE", "LOGICAL / REASONING ABILITY"}
        if m.group(1).strip() not in excluded:
            return m.group(1).strip()
    return None


def parse_answer_line(answer_text):
    """Parse 'Answer: X' or 'Answer: X (text)' -> (correct_letter_or_None, answer_text)"""
    m = re.match(r"Answer:\s*([A-Da-d])", answer_text)
    if m:
        return m.group(1).upper(), None
    m = re.match(r"Answer:\s*([A-D]) \(\s*([^)]+)\s*\)", answer_text)
    if m:
        return m.group(1).upper(), m.group(2).strip()
    m = re.match(r"Answer:\s*(\d+)", answer_text)
    if m:
        return None, m.group(1).strip()
    m = re.match(r"Answer:\s*(.+)", answer_text)
    if m:
        val = m.group(1).strip()
        if re.match(r"^[A-Da-d]$", val):
            return val.upper(), None
        return None, val
    return None, None


# ---- MAIN PARSING ----
questions = []
ds_options = None  # shared 5-option set for Data Sufficiency
seen_ids = set()
skipped_reasons = []
validated = {"total": 0, "parsed": 0, "skipped": 0, "reasons": []}

i = 0
while i < len(lines):
    line = lines[i]

    # Skip intro / mastery / headers
    if re.match(r"^[1-5]\.\s*(Data Sufficiency|Arrangements|Logical Deductions|Puzzles & Coding|Time & Logic)", line):
        i += 1
        continue
    if "MASTERY GUIDE" in line or "Covers HCL" in line or "LOGICAL / REASONING ABILITY" in line:
        i += 1
        continue

    # Question start: Q<number>. or <section>.S<number>.
    q_start = re.match(r"^(Q\d+)\.", line)
    ds_start = re.match(r"^(\d+\.S\d+)\.", line)

    if not q_start and not ds_start:
        i += 1
        continue

    q_id = q_start.group(1) if q_start else ds_start.group(1)

    # Skip duplicates
    if q_id in seen_ids:
        skipped_reasons.append(f"Duplicate question ID: {q_id}")
        i += 1
        continue
    seen_ids.add(q_id)

    # ---- COLLECT QUESTION BLOCK ----
    # The question block runs from the current line until:
    #   - next Q# or S# marker
    #   - a section header (1. Arrangements, etc.)
    #   - "Master Rules" / "Shortcuts" / "Practice Questions"
    #   - an "Answer:" line (for the current question's answer)
    #   - a "Directions:" line (for passage-based questions)

    block_lines = []
    dir_lines = []
    in_options_section = False
    answer_found = False
    directions_found = False

    j = i + 1
    while j < len(lines):
        l = lines[j].rstrip()

        # Stop conditions
        # Section headers look like: "1. Data Sufficiency", "2. Arrangements", etc.
        # DS options look like: "1. Statement I alone is sufficient...", "2. Statement II alone is sufficient..."
        # Distinguish: if the text after "1." is a known category name, it's a section header.
        # Otherwise (DS statements), it's an option line and we should continue collecting.
        is_section_header = False
        if re.match(r"^[1-5]\.\s*", l):
            after_num = re.sub(r"^[1-5]\.\s*", "", l).strip()
            section_keywords = {"Data Sufficiency", "Arrangements", "Logical Deductions",
                                "Puzzles & Coding", "Time & Logic"}
            if after_num in section_keywords:
                is_section_header = True

        if re.match(r"^(Q\d+\.|S\d+\.)", l):
            break
        if is_section_header:
            break
        if "Master Rules" in l or "Shortcuts" in l or "Practice Questions" in l:
            break
        if l.startswith("Answer:") and not answer_found:
            # We've hit the answer line for this question
            answer_found = True
            # Still collect the answer line, but stop after it
            block_lines.append(l)
            # Now collect options and rule after answer
            j += 1
            # Collect options and rule lines
            while j < len(lines):
                ll = lines[j].rstrip()
                # Stop if we hit another question or section
                if re.match(r"^(Q\d+\.|S\d+\.)", ll) or re.match(r"^[1-5]\.\s", ll):
                    break
                # Stop if we hit a new question ID
                if re.match(r"^Q\d+\.", ll):
                    break
                # Stop at Directions
                if ll.startswith("Directions:") or (ll.strip().startswith("Directions") and ":" in ll):
                    directions_found = True
                    dir_lines.append(ll)
                    j += 1
                    # Collect directions lines
                    while j < len(lines):
                        ddl = lines[j].rstrip()
                        if re.match(r"^(Q\d+\.|S\d+\.)", ddl) or re.match(r"^[1-5]\.\s", ddl):
                            break
                        dir_lines.append(ddl)
                        j += 1
                    # After directions, continue looking for options/answer
                    # but we already have the answer above
                    break
                # Stop at master rules
                if "Master Rules" in ll or "Shortcuts" in ll:
                    break
                block_lines.append(ll)
                j += 1
            break

        # Stop at Directions passage at the top
        if l.startswith("Directions:") and not directions_found:
            directions_found = True
            dir_lines.append(l)
            j += 1
            while j < len(lines):
                ddl = lines[j].rstrip()
                if re.match(r"^(Q\d+\.|S\d+\.)", ddl) or re.match(r"^[1-5]\.\s", ddl):
                    break
                if "Master Rules" in ddl or "Shortcuts" in ddl:
                    break
                block_lines.append(ll)  # add to block but mark as directions
                j += 1
            # After directions, continue collecting (options follow)
            # But we need to handle this specially - directions usually come before options
            # For now, just add the dir lines and continue
            # Actually, let's just add them and let the option parser handle it
            # We'll just add the dir lines and break to let the main logic handle options
            # Reset and continue
            # Actually, let's just add dir_lines and then break out to process below
            # For simplicity, let's just collect everything and post-process
            # Let's just add the dir lines and break
            # We already added them above in dir_lines
            # Let's break and process
            break

        block_lines.append(l)
        j += 1

    # ---- PROCESS THE BLOCK ----
    full_block = "\n".join(block_lines)

    # --- Extract Directions passage ---
    directions_passage = None
    if dir_lines:
        dir_text = " ".join(dir_lines)
        # Remove "Directions:" prefix
        dir_text = re.sub(r"^Directions:\s*", "", dir_text, flags=re.IGNORECASE).strip()
        if dir_text:
            directions_passage = dir_text

    # --- Extract topic tag ---
    # Look for [Topic Name] in the full block
    topic_tag = extract_topic_from_text(full_block)

    # --- Parse Answer ---
    answer_match = re.search(r"Answer:\s*(.+?)(?=\n|$)", full_block)
    correct_letter = None
    answer_text = None
    if answer_match:
        answer_raw = answer_match.group(1).strip()
        correct_letter, answer_text = parse_answer_line(answer_raw)

    # --- Determine if Data Sufficiency ---
    is_ds = topic_tag and "Data Sufficiency" in topic_tag

    # --- Shared DS options (stored once) ---
    if is_ds:
        if ds_options is None:
            ds_options = [
                "Statement I alone is sufficient, but statement II alone is not sufficient",
                "Statement II alone is sufficient, but statement I alone is not sufficient",
                "Either I or II is sufficient",
                "Data in both the statements together are not sufficient",
                "Both I and II are needed",
            ]
        correct_index = None
        # correct_letter for DS is 1-5
        if correct_letter and correct_letter.isdigit():
            idx = int(correct_letter) - 1
            if 0 <= idx < 5:
                correct_index = idx
        if correct_index is None and answer_text:
            for j, opt in enumerate(ds_options):
                if opt.lower() in answer_text.lower():
                    correct_index = j
                    break
        if correct_index is None:
            correct_index = 0  # fallback
    else:
        correct_index = None

    # --- Parse Options ---
    # Options appear as "X) text" or "X. text" on separate lines
    # Collect all option lines from the block
    option_texts = []

    # Find all "X) text" patterns (letter options A-E)
    for m in re.finditer(r"^\s*([A-Da-d])\)\s*(.+)$", full_block, re.MULTILINE):
        label = m.group(1)
        # The text after ")": strip leading whitespace, but stop before "Answer:" or "Rule:" or next option
        txt = m.group(2).strip()
        # Trim at Answer: or Rule:
        txt = re.sub(r"\s+Answer:.*$", "", txt, flags=re.DOTALL).strip()
        txt = re.sub(r"\s+Rule:.*$", "", txt, flags=re.DOTALL).strip()
        txt = re.sub(r"\s+DS Rule:.*$", "", txt, flags=re.DOTALL).strip()
        if txt:
            option_texts.append((label, txt))

    # Find all "X. text" patterns (numbered options 1-5 for DS)
    for m in re.finditer(r"^\s*([1-5])\.\s*(.+)$", full_block, re.MULTILINE):
        label = m.group(1)
        txt = m.group(2).strip()
        txt = re.sub(r"\s+Answer:.*$", "", txt, flags=re.DOTALL).strip()
        txt = re.sub(r"\s+Rule:.*$", "", txt, flags=re.DOTALL).strip()
        txt = re.sub(r"\s+DS Rule:.*$", "", txt, flags=re.DOTALL).strip()
        # Avoid duplicating if same text already added (with same label)
        already = any(existing_label == label and existing_txt == txt
                      for existing_label, existing_txt in option_texts)
        if not already:
            option_texts.append((label, txt))

    # --- Determine correctIndex for non-DS ---
    if not is_ds and correct_index is None and correct_letter:
        letter_idx = ord(correct_letter.upper()) - ord("A")
        if letter_idx < len(option_texts):
            correct_index = letter_idx

    # If still no correctIndex and we have >=2 options, use first (mark skipped)
    if correct_index is None and len(option_texts) >= 2:
        correct_index = 0
        skipped_reasons.append(
            f"Q{q_id}: Could not match answer to option, using first option, answer='{answer_text}'"
        )
    elif correct_index is None:
        correct_index = -1

    # --- Build options list ---
    options_list = []
    for lbl, txt in option_texts:
        clean = normalize_option_text(txt)
        if clean:
            options_list.append({"text": clean, "isCorrect": False})

    # Mark correct option (only if we have options and a valid index)
    if correct_index is not None and 0 <= correct_index < len(options_list):
        options_list[correct_index]["isCorrect"] = True

    # --- Question text cleaning ---
    # Question text is everything before the options start
    # Remove the [Topic] tag from the block
    question_text = re.sub(r"\[[^\]]*\]\s*$", "", full_block).strip()
    question_text = re.sub(r"Answer:.*$", "", question_text, flags=re.DOTALL).strip()
    question_text = re.sub(r"Rule:.*$", "", question_text, flags=re.DOTALL).strip()
    question_text = re.sub(r"DS Rule:.*$", "", question_text, flags=re.DOTALL).strip()
    question_text = question_text.strip()
    # Remove trailing . or ,
    while question_text and question_text[-1] in (".", ","):
        question_text = question_text[:-1]
    question_text = question_text.strip()

    # --- needsVisual detection ---
    needs_visual = False
    if not question_text:
        needs_visual = True
    if len(options_list) < 2:
        needs_visual = True
    if topic_tag and any(
        kw in topic_tag for kw in ["Non-Verbal", "Picture", "Diagrammatic", "Analogy (figures)"]
    ):
        needs_visual = True

    # --- Build question object ---
    q_obj = {
        "id": q_id,
        "section": (
            "Data Sufficiency & Interpretation"
            if is_ds
            else (topic_tag or "Unknown")
        ),
        "topic": topic_tag or "Uncategorized",
        "question": question_text,
        "options": options_list,
        "correctIndex": correct_index,
        "explanation": "",
        "directions": directions_passage,
        "needsVisual": needs_visual,
    }

    # Set explanation
    if is_ds:
        rule_part = ""
        if ds_options and correct_index is not None and correct_index < len(ds_options):
            rule_part = ds_options[correct_index]
        q_obj["explanation"] = f"Data Sufficiency. {rule_part}".strip()
    elif answer_text:
        q_obj["explanation"] = answer_text
    elif ds_options and correct_index is not None and correct_index < len(ds_options):
        q_obj["explanation"] = ds_options[correct_index]

    # If question_text is empty or options < 2, mark needsVisual
    if not question_text or len(options_list) < 2:
        q_obj["needsVisual"] = True

    # Set section name
    if is_ds:
        q_obj["section"] = "Data Sufficiency & Interpretation"
    elif topic_tag:
        q_obj["section"] = topic_tag
    else:
        q_obj["section"] = "Unknown"

    questions.append(q_obj)
    validated["total"] += 1
    i = j  # skip to next question

# ---- DROP questions with < 2 options ----
final_questions = []
for q in questions:
    if len(q["options"]) < 2:
        skipped_reasons.append(
            f"Dropped Q{q['id']}: fewer than 2 valid options (got {len(q['options'])}"
        )
        validated["skipped"] += 1
        continue
    final_questions.append(q)

validated["parsed"] = len(final_questions)
validated["skipped"] += validated["total"] - validated["parsed"]

# ---- REPORTS ----
print("=" * 60)
print("PARSING REPORT")
print("=" * 60)
print(f"Total question blocks found: {validated['total']}")
print(f"Successfully parsed: {validated['parsed']}")
print(f"Skipped/dropped: {validated['skipped']}")
print()

if skipped_reasons:
    print("Skipped / Reason items (first 30):")
    for r in skipped_reasons[:30]:
        print(f"  - {r}")
    if len(skipped_reasons) > 30:
        print(f"  ... and {len(skipped_reasons) - 30} more")
print()

# Count by section
section_counts = {}
needs_visual_count = 0
for q in final_questions:
    sec = q["section"]
    section_counts[sec] = section_counts.get(sec, 0) + 1
    if q["needsVisual"]:
        needs_visual_count += 1

print("Questions by section:")
for sec, cnt in sorted(section_counts.items()):
    print(f"  {sec}: {cnt}")
print(f"\nQuestions with needsVisual: True: {needs_visual_count}")
print()

# Sample
print("Sample parsed questions (first 5):")
for q in final_questions[:5]:
    print(f"\n  ID: {q['id']}")
    print(f"  Section: {q['section']}")
    print(f"  Topic: {q['topic']}")
    print(f"  Question: {q['question'][:100]}...")
    print(f"  Options: {[(o['text'], o['isCorrect']) for o in q['options']]}")
    print(f"  correctIndex: {q['correctIndex']}")
    print(f"  needsVisual: {q['needsVisual']}")
    if q["directions"]:
        print(f"  directions: {q['directions'][:80]}...")
print()

# ---- SAVE JSON ----
output_path = "reasoning_questions.json"
with open(output_path, "w", encoding="utf8") as outf:
    json.dump(final_questions, outf, indent=2, ensure_ascii=False)

print(f"Saved {len(final_questions)} questions to {output_path}")
print("Done.")
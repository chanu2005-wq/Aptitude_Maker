#!/usr/bin/env python3
"""
Complete question extraction from all Markdown files in markitdown/.
Processes every .md file, extracts all questions, produces a structured JSON bank.
Handles multiple formats: slide-based, Q1.-based, reasoning statements, etc.
"""

import json
import re
import os
from collections import defaultdict

ROOT = '/Users/chanu2005/Desktop/goal/hackathons/aptitude_maker'
SOURCE_DIR = os.path.join(ROOT, 'markitdown')
OUTPUT_FILE = os.path.join(ROOT, 'question_bank.json')
MANIFEST_FILE = os.path.join(ROOT, 'extraction_manifest.json')

EXCLUDE_PATTERNS = ['.venv', 'node_modules']
EXCLUDE_FILES = {'formulas.md', 'resume.md'}

# Non-question content to filter out
NON_QUESTION_PATTERNS = [
    r'^(thank you|thanks|the end|directions|master rules)\b',
    r'^(concept|question\s*solution)\s*$',
    r'^(question|solution)\s*$',
    r'^all the best\b',
]

def should_exclude(path):
    for pat in EXCLUDE_PATTERNS:
        if pat in path:
            return True
    return False

def discover_md_files():
    files = []
    for dirpath, dirnames, filenames in os.walk(SOURCE_DIR):
        dirnames[:] = [d for d in dirnames if not should_exclude(os.path.join(dirpath, d))]
        for fn in filenames:
            if fn.endswith('.md') and fn not in EXCLUDE_FILES:
                files.append(os.path.join(dirpath, fn))
    return sorted(files)

def clean_text(t):
    if t is None:
        return ''
    t = re.sub(r'\r\n', '\n', t)
    t = re.sub(r'\r', '\n', t)
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r'\n{3,}', '\n\n', t)
    return t.strip()

def is_non_question(text):
    """Check if text is non-question content."""
    t = text.strip().lower()
    for pat in NON_QUESTION_PATTERNS:
        if re.match(pat, t):
            return True
    # Filter out very short text
    if len(t) < 10:
        return True
    return False

def extract_options_from_lines(text):
    """Extract options where each option is on its own line starting with a letter or number."""
    options = []
    seen = set()
    for line in text.split('\n'):
        line = clean_text(line)
        # letter option: a. text or A. text or a) text
        m = re.match(r'^([a-dA-D])\s*[.)]\s*(.+)$', line)
        if m:
            content = clean_text(m.group(2))
            # If content itself contains another option marker, split further via inline
            if re.search(r'\s[a-dA-D]\s*[.)]\s', content):
                inline_opts = extract_options_inline(line)
                for o in inline_opts:
                    if o.lower() not in seen:
                        seen.add(o.lower())
                        options.append(o)
            else:
                if content and content.lower() not in seen:
                    seen.add(content.lower())
                    options.append(content)
            continue
        # numbered option: 1. text or 2. text (for reasoning)
        m = re.match(r'^([1-5])\s*\.\s*(.+)$', line)
        if m:
            content = clean_text(m.group(2))
            if content and content.lower() not in seen:
                seen.add(content.lower())
                options.append(content)
    return options


def extract_options_inline(text):
    """Extract MCQ options from inline text like 'a. 84 b. 87 c. 81 d. 83'.
    Handles cases where options are run together without spaces."""
    options = []
    # Split on letter+separator pattern
    parts = re.split(r'([a-dA-D])\s*[.)]\s*', text)
    seen = set()
    i = 1
    while i < len(parts) - 1:
        letter = parts[i].strip()
        content = parts[i + 1].strip() if i + 1 < len(parts) else ''
        # Trim content at next option marker (trailing space optional for last option)
        next_marker = re.search(r'\s[a-dA-D]\s*[.)]\s', content)
        if not next_marker:
            # Try without trailing space (last option at end of string)
            next_marker = re.search(r'\s[a-dA-D]\s*[.)]\s*$', content)
        if next_marker:
            content = content[:next_marker.start()].strip()
        content = clean_text(content)
        if content and len(content) > 1 and content.lower() not in seen:
            seen.add(content.lower())
            options.append(content)
        i += 2
    return options


def extract_options_from_text(text):
    """Extract MCQ options from text. Tries inline first (handles multiple options per line),
    then line-based as fallback."""
    # Try inline first - handles cases like 'a. 84 b. 87 c. 81 d. 83' on one line
    opts = extract_options_inline(text)
    if len(opts) >= 2:
        return opts
    # Fall back to line-based extraction
    opts = extract_options_from_lines(text)
    if len(opts) >= 2:
        return opts
    return []


def remove_options_from_text(q_text, options):
    """Strip option text from the end of question text."""
    if not options:
        return q_text
    opt_texts = sorted([o for o in options if len(o) > 3], key=len, reverse=True)
    for opt in opt_texts:
        q_text = re.sub(
            r'\s*[a-dA-D1-5]\s*[.)]\s*' + re.escape(opt) + r'\s*$',
            '', q_text, flags=re.IGNORECASE
        )
    # Remove trailing inline option sequences
    q_text = re.sub(r'\s+[a-dA-D]\s*[.)]\s*.+$', '', q_text).strip()
    return clean_text(q_text)


def parse_slide_based(content, filename, topic_name):
    """Parse slide-based markdown files."""
    questions = []
    slides = re.split(r'<!--\s*Slide number:\s*\d+\s*-->', content)
    
    q_counter = 0
    image_only_slides = 0
    empty_slides = 0
    
    for slide in slides:
        slide_clean = clean_text(slide)
        if not slide_clean or len(slide_clean) < 5:
            empty_slides += 1
            continue
        # Remove image placeholders
        slide_no_img = re.sub(r'!\[.*?\]\(.*?\)', '', slide_clean)
        slide_no_img = clean_text(slide_no_img)
        if not slide_no_img or len(slide_no_img) < 3:
            image_only_slides += 1
            continue
        # Skip pure date/footer lines
        if re.match(r'^\d{1,2}/\d{1,2}/\d{4}\s*\d*$', slide_no_img):
            empty_slides += 1
            continue
        low = slide_no_img.lower()
        if low in ('question', 'solution', 'concept', 'directions', 'master rules', 'thank you', 'the end'):
            empty_slides += 1
            continue
        if low == topic_name.lower():
            empty_slides += 1
            continue
        # Filter out "Thank you" and similar
        if is_non_question(slide_no_img):
            empty_slides += 1
            continue
        
        # Try to find question number at start
        q_match = re.match(r'^(\d+)\s*[.)]\s*(.+)$', slide_no_img, re.DOTALL)
        q_num = None
        if q_match:
            q_num = q_match.group(1)
            q_text = q_match.group(2).strip()
        else:
            q_text = slide_no_img
        
        # Remove question number prefix
        if q_num:
            q_text = re.sub(r'^\d+\s*[.)]\s*', '', q_text)
        
        # Extract options
        options = extract_options_from_text(slide_no_img)
        
        # Remove options from question text
        q_text = remove_options_from_text(q_text, options)
        
        if not q_text or len(q_text) < 5:
            empty_slides += 1
            continue
        
        low = q_text.lower()
        if low in ('question', 'solution', 'concept', 'directions', 'master rules', 'thank you', 'the end'):
            empty_slides += 1
            continue
        if low == topic_name.lower():
            empty_slides += 1
            continue
        if is_non_question(q_text):
            empty_slides += 1
            continue
        # Filter out just the topic title
        if q_text.strip().lower() == topic_name.strip().lower():
            empty_slides += 1
            continue

        q_counter += 1
        questions.append({
            'id': f'Q_{topic_name.replace(" ", "_")}_{q_counter}',
            'topic': topic_name,
            'subtopic': None,
            'questionText': q_text,
            'options': options,
            'correctAnswer': None,
            'explanation': None,
            'difficulty': 'Medium',
            'sourceFile': filename,
            'sourceQuestionNumber': q_num,
            'answerStatus': 'needs_review',
            'aiGenerated': False,
        })
    
    return questions, image_only_slides, empty_slides


def parse_probability_md(content, filename):
    """Parse Probability.md specific format:
    Slides with 'Question' / 'Solution' headers, question text follows.
    Each slide = one question. No multi-part splitting within slides."""
    questions = []
    slides = re.split(r'<!--\s*Slide number:\s*\d+\s*-->', content)
    
    q_counter = 0
    image_only_slides = 0
    empty_slides = 0
    topic = topic_name_from_filename(filename)
    print(f'DEBUG parse_probability_md: {len(slides)} slides, topic={topic}', flush=True)
    
    for slide in slides:
        slide_clean = clean_text(slide)
        if not slide_clean or len(slide_clean) < 5:
            empty_slides += 1
            continue
        # Remove image placeholders
        slide_no_img = re.sub(r'!\[.*?\]\(.*?\)', '', slide_clean)
        slide_no_img = clean_text(slide_no_img)
        if not slide_no_img or len(slide_no_img) < 3:
            image_only_slides += 1
            continue
        
        low = slide_no_img.lower()
        # Skip pure headers
        if low in ('question', 'solution', 'concept', 'thank you', 'the end'):
            empty_slides += 1
            continue
        if is_non_question(slide_no_img):
            empty_slides += 1
            continue
        
        # Remove 'Question' / 'Solution' headers and dates
        text = re.sub(r'\bQuestion\s*:?\s*', '', slide_no_img, flags=re.IGNORECASE)
        text = re.sub(r'\bSolution\s*:?\s*', '', text, flags=re.IGNORECASE)
        text = re.sub(r'\d{1,2}/\d{1,2}/\d{4}', '', text)
        text = clean_text(text)
        
        if not text or len(text) < 5:
            empty_slides += 1
            continue
        
        # Filter out topic title
        if text.strip().lower() == topic.lower():
            empty_slides += 1
            continue
        
        # Extract options (a. b. c. d. format)
        options = extract_options_from_text(text)
        q_text = remove_options_from_text(text, options)
        
        if not q_text or len(q_text) < 5:
            empty_slides += 1
            continue
        
        # Filter out non-question content
        q_low = q_text.lower()
        if q_low == topic.lower():
            empty_slides += 1
            continue
        if is_non_question(q_text):
            empty_slides += 1
            continue
        
        q_counter += 1
        print(f'DEBUG Q{q_counter}: {q_text[:60]} opts={len(options)}', flush=True)
        questions.append({
            'id': f'Q_{topic.replace(" ", "_")}_{q_counter}',
            'topic': topic,
            'subtopic': None,
            'questionText': q_text,
            'options': options,
            'correctAnswer': None,
            'explanation': None,
            'difficulty': 'Medium',
            'sourceFile': filename,
            'sourceQuestionNumber': None,
            'answerStatus': 'needs_review',
            'aiGenerated': False,
        })
    
    return questions, image_only_slides, empty_slides


def topic_name_from_filename(filename):
    base = os.path.basename(filename)
    name = base.replace('.md', '')
    mapping = {
        'Allegation and mixture': 'Alligation & Mixture',
        'Boats & streams & race and games': 'Boats & Streams',
        'Permutation & Combination': 'Permutation & Combination',
        'Pipes and Cistern': 'Pipes & Cistern',
        'Problems on Ages': 'Problems on Ages',
        'Profit and Loss': 'Profit & Loss',
        'Quadratic Equations': 'Quadratic Equations',
        'Ratio and Proportion': 'Ratio & Proportion',
        'Simple Interest': 'Simple Interest',
        'Time and work': 'Time & Work',
        'Time,speed and distance': 'Time, Speed & Distance',
        'Compound Interest': 'Compound Interest',
        'Mensuration-2D': 'Mensuration 2D',
        'Mensuration-3D': 'Mensuration 3D',
        'Probability': 'Probability',
    }
    return mapping.get(name, name)


def parse_reasoning_based(content, filename):
    """Parse reasoning.md format: Q1. with statements I/II, options 1-5, Answer: X."""
    questions = []
    q_blocks = re.split(r'(?=\bQ\d+\.\s)', content)
    
    q_counter = 0
    for block in q_blocks:
        block = clean_text(block)
        if not block or len(block) < 10:
            continue
        if not block.startswith('Q'):
            continue
        
        qm = re.match(r'Q(\d+)\.\s*(.+)$', block, re.DOTALL)
        if not qm:
            continue
        q_source_num = qm.group(1)
        rest = qm.group(2)
        
        options_start = re.search(r'\n\s*[1-5]\.\s+', rest)
        if options_start:
            q_text = rest[:options_start.start()].strip()
            opts_section = rest[options_start.start():]
        else:
            q_text = rest.strip()
            opts_section = ''
        
        q_text = clean_text(q_text)
        
        options = []
        opt_matches = re.findall(
            r'([1-5])\s*\.\s*([^1-5\n]+?)(?=\s*[1-5]\s*\.\s|Answer:|$)',
            opts_section, re.DOTALL | re.IGNORECASE
        )
        seen = set()
        for num, content_opt in opt_matches:
            content_opt = clean_text(content_opt)
            if content_opt and content_opt.lower() not in seen:
                seen.add(content_opt.lower())
                options.append(content_opt)
        
        if len(options) < 2:
            for line in opts_section.split('\n'):
                line = clean_text(line)
                m = re.match(r'^([1-5])\s*\.\s*(.+)$', line)
                if m:
                    content_opt = clean_text(m.group(2))
                    if content_opt and content_opt.lower() not in [o.lower() for o in options]:
                        options.append(content_opt)
        
        correct_answer = None
        am = re.search(r'Answer:\s*(\d)', block)
        if am and options:
            ans_idx = int(am.group(1)) - 1
            if 0 <= ans_idx < len(options):
                correct_answer = options[ans_idx]
        
        explanation = None
        em = re.search(r'Answer:\s*\d[\s\S]*?(?:Rule:|$)', block)
        if em:
            explanation = clean_text(em.group(0))
        
        topic = 'Reasoning'
        subtopic = None
        block_start = block[:500]
        if 'Data Sufficiency' in block_start:
            subtopic = 'Data Sufficiency'
        elif 'Data Interpretation' in block_start:
            subtopic = 'Data Interpretation'
        elif 'Arrangements' in block_start:
            subtopic = 'Arrangements'
        elif 'Logical Deductions' in block_start:
            subtopic = 'Logical Deductions'
        elif 'Puzzles' in block_start:
            subtopic = 'Puzzles & Coding'
        elif 'Time & Logic' in block_start:
            subtopic = 'Time & Logic'
        
        if not q_text or len(q_text) < 5:
            continue
        
        q_counter += 1
        questions.append({
            'id': f'REASON_{q_source_num}_{q_counter}',
            'topic': topic,
            'subtopic': subtopic,
            'questionText': q_text,
            'options': options,
            'correctAnswer': correct_answer,
            'explanation': explanation,
            'difficulty': 'Medium',
            'sourceFile': filename,
            'sourceQuestionNumber': q_source_num,
            'answerStatus': 'verified' if correct_answer else 'needs_review',
            'aiGenerated': False,
        })
    return questions


def detect_topic_from_filename(filename):
    return topic_name_from_filename(filename)


def count_expected_questions(content, filename):
    basename = os.path.basename(filename)
    count = 0
    if basename == 'reasoning.md':
        count = len(re.findall(r'^Q\d+\.\s', content, re.MULTILINE))
    elif basename == 'Probability.md':
        lines = content.split('\n')
        for i, line in enumerate(lines):
            if line.strip() == 'Question':
                for j in range(i+1, min(i+4, len(lines))):
                    nxt = lines[j].strip()
                    if nxt and nxt not in ('Question', 'Solution') and not nxt.startswith('<!--'):
                        count += 1
                        break
    else:
        for line in content.split('\n'):
            line = line.strip()
            if re.match(r'^\d+\s*[.)]\s', line):
                count += 1
    return count


def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8', errors='replace') as f:
        content = f.read()
    
    filename = os.path.basename(filepath)
    
    if filename in EXCLUDE_FILES:
        return {
            'questions': [],
            'filename': filename,
            'topic': 'excluded',
            'detected_slides': 0,
            'extracted_count': 0,
            'lines': content.count('\n') + 1,
            'size': os.path.getsize(filepath),
            'expected_questions': 0,
            'image_only_slides': 0,
            'empty_slides': 0,
            'status': 'Excluded (not a question source)',
        }
    
    topic = detect_topic_from_filename(filename)
    is_probability = filename == 'Probability.md'
    is_reasoning = filename == 'reasoning.md'
    
    image_only_slides = 0
    empty_slides = 0
    
    if is_probability:
        result = parse_probability_md(content, filename)
        questions = result[0]
        image_only_slides = result[1]
        empty_slides = result[2]
    elif is_reasoning:
        questions = parse_reasoning_based(content, filename)
    else:
        result = parse_slide_based(content, filename, topic)
        questions = result[0]
        image_only_slides = result[1]
        empty_slides = result[2]
    
    expected = count_expected_questions(content, filename)
    detected_slides = len(re.findall(r'<!--\s*Slide number:\s*\d+\s*-->', content))
    
    return {
        'questions': questions,
        'filename': filename,
        'topic': topic,
        'detected_slides': detected_slides,
        'extracted_count': len(questions),
        'expected_questions': expected,
        'image_only_slides': image_only_slides,
        'empty_slides': empty_slides,
        'lines': content.count('\n') + 1,
        'size': os.path.getsize(filepath),
        'status': 'Complete',
    }


def main():
    files = discover_md_files()
    print(f'Discovered {len(files)} markdown files (excluding .venv):')
    for f in files:
        print(f'  {os.path.relpath(f, ROOT)}')
    
    all_questions = []
    manifest = []
    
    for filepath in files:
        rel = os.path.relpath(filepath, ROOT)
        print(f'\nProcessing: {rel}')
        try:
            result = process_file(filepath)
            all_questions.extend(result['questions'])
            manifest.append({
                'filename': result['filename'],
                'relativePath': rel,
                'size': result['size'],
                'lines': result['lines'],
                'detectedSlides': result['detected_slides'],
                'expectedQuestions': result.get('expected_questions', 0),
                'extractedQuestions': result['extracted_count'],
                'imageOnlySlides': result.get('image_only_slides', 0),
                'emptySlides': result.get('empty_slides', 0),
                'topic': result['topic'],
                'status': result['status'],
            })
            print(f'  Slides: {result["detected_slides"]}, Expected Q: {result.get("expected_questions", 0)}, Extracted: {result["extracted_count"]}, Image-only: {result.get("image_only_slides", 0)}')
        except Exception as e:
            print(f'  ERROR: {e}')
            import traceback
            traceback.print_exc()
            manifest.append({
                'filename': os.path.basename(filepath),
                'relativePath': rel,
                'size': os.path.getsize(filepath),
                'lines': 0,
                'detectedSlides': 0,
                'expectedQuestions': 0,
                'extractedQuestions': 0,
                'imageOnlySlides': 0,
                'emptySlides': 0,
                'topic': 'unknown',
                'status': f'Error: {str(e)}',
            })
    
    # Deduplicate by question text
    seen = set()
    unique_questions = []
    duplicates = 0
    for q in all_questions:
        key = q['questionText'].strip().lower()
        if key in seen:
            duplicates += 1
            continue
        seen.add(key)
        # Add _id alias for frontend compatibility (frontend code uses q._id)
        q['_id'] = q['id']
        unique_questions.append(q)
    
    verified = sum(1 for q in unique_questions if q['answerStatus'] == 'verified')
    needs_review = sum(1 for q in unique_questions if q['answerStatus'] == 'needs_review')
    with_opts = sum(1 for q in unique_questions if q['options'])
    
    print(f'\n=== EXTRACTION SUMMARY ===')
    print(f'Total files discovered: {len(files)}')
    print(f'Total questions extracted (before dedup): {len(all_questions)}')
    print(f'Duplicates removed: {duplicates}')
    print(f'Unique questions: {len(unique_questions)}')
    print(f'Questions with options: {with_opts}')
    print(f'Questions without options: {len(unique_questions) - with_opts}')
    print(f'Verified answers: {verified}')
    print(f'Needs review: {needs_review}')
    
    topic_counts = defaultdict(int)
    for q in unique_questions:
        topic_counts[q['topic']] += 1
    print(f'\nQuestions by topic:')
    for t, c in sorted(topic_counts.items()):
        print(f'  {t}: {c}')
    
    print(f'\n=== PER-FILE RECONCILIATION ===')
    total_expected = 0
    total_extracted = 0
    total_image_only = 0
    for m in manifest:
        if m['topic'] == 'excluded':
            continue
        total_expected += m.get('expectedQuestions', 0)
        total_extracted += m['extractedQuestions']
        total_image_only += m.get('imageOnlySlides', 0)
        missing = m.get('expectedQuestions', 0) - m['extractedQuestions']
        flag = ' <-- CHECK' if missing > 0 and m.get('imageOnlySlides', 0) == 0 else ''
        print(f"  {m['filename']}: expected={m.get('expectedQuestions', 0)}, extracted={m['extractedQuestions']}, imgOnly={m.get('imageOnlySlides', 0)}, missing={missing}{flag}")
    
    print(f'\n  TOTAL: expected={total_expected}, extracted={total_extracted}, image_only_slides={total_image_only}')
    
    output = {
        'generatedAt': '2026-12-04',
        'sourceDirectory': 'markitdown/',
        'totalFiles': len(files),
        'excludedFiles': list(EXCLUDE_FILES),
        'totalQuestions': len(unique_questions),
        'verifiedAnswers': verified,
        'needsReview': needs_review,
        'questionsWithOptions': with_opts,
        'questionsWithoutOptions': len(unique_questions) - with_opts,
        'duplicateCount': duplicates,
        'topics': dict(topic_counts),
        'totalExpectedQuestions': total_expected,
        'totalImageOnlySlides': total_image_only,
        'questions': unique_questions,
    }
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)
    print(f'\nSaved question bank to: {OUTPUT_FILE}')
    
    with open(MANIFEST_FILE, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    print(f'Saved extraction manifest to: {MANIFEST_FILE}')

if __name__ == '__main__':
    main()

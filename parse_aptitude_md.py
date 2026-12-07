#!/usr/bin/env python3
"""
Parse aptitude markdown files into a structured question bank.

Source files are in markitdown/aptitude_md/*.md
These files contain questions WITHOUT marked correct answers.
Each parsed question is flagged needs_review=true.
"""

import json
import re
import os
import glob
from collections import defaultdict

SOURCE_DIR = 'markitdown/aptitude_md'
OUTPUT_FILE = 'question_bank.json'

# Map filename → topic name and category
TOPIC_MAP = {
    'Allegation and mixture.md': ('Alligation & Mixture', 'aptitude'),
    'Averages.md': ('Averages', 'aptitude'),
    'Boats & streams & race and games.md': ('Boats & Streams', 'aptitude'),
    'Compound Interest.md': ('Compound Interest', 'aptitude'),
    'Discount.md': ('Discount', 'aptitude'),
    'Mensuration-2D.md': ('Mensuration 2D', 'aptitude'),
    'Mensuration-3D.md': ('Mensuration 3D', 'aptitude'),
    'Partnership.md': ('Partnership', 'aptitude'),
    'Percentages.md': ('Percentages', 'aptitude'),
    'Permutation & Combination.md': ('Permutation & Combination', 'aptitude'),
    'Pipes and Cistern.md': ('Pipes & Cistern', 'aptitude'),
    'Probability.md': ('Probability', 'aptitude'),
    'Problems on Ages.md': ('Problems on Ages', 'aptitude'),
    'Profit and Loss.md': ('Profit & Loss', 'aptitude'),
    'Quadratic Equations.md': ('Quadratic Equations', 'aptitude'),
    'Ratio and Proportion.md': ('Ratio & Proportion', 'aptitude'),
    'Simple Interest.md': ('Simple Interest', 'aptitude'),
    'Statistics.md': ('Statistics', 'aptitude'),
    'Time and work.md': ('Time & Work', 'aptitude'),
    'Time,speed and distance.md': ('Time, Speed & Distance', 'aptitude'),
    'reasoning.md': ('Reasoning', 'reasoning'),
}


def clean_text(t):
    """Normalize whitespace in a text block."""
    return re.sub(r'\s+', ' ', t).strip()


def strip_headers(slide):
    """Remove 'Question', 'Solution', dates, slide numbers from slide text."""
    slide = re.sub(r'\bQuestion\s*:?\s*', '', slide, flags=re.IGNORECASE)
    slide = re.sub(r'\bSolution\s*:?\s*', '', slide, flags=re.IGNORECASE)
    slide = re.sub(r'\d{1,2}/\d{1,2}/\d{4}', '', slide)
    # Remove standalone slide numbers at start or end
    slide = re.sub(r'^\d+\s*$', '', slide, flags=re.MULTILINE)
    slide = re.sub(r'\n\d+\s*$', '', slide)
    return clean_text(slide)


def extract_options_inline(slide):
    """Extract multiple-choice options from inline text like 'a. 84 b. 87 c. 81 d. 83'."""
    options = []
    # Split on letter+separator pattern to get option segments
    parts = re.split(r'([a-dA-D])\s*[\.)]\s*', slide)
    # parts[0] is text before first option, then alternating letter, text
    seen = set()
    i = 1
    while i < len(parts) - 1:
        letter = parts[i]
        text = clean_text(parts[i + 1] if i + 1 < len(parts) else '')
        # Stop at next letter+separator
        if text and len(text) > 1 and text.lower() not in seen:
            # Trim text at next option marker
            next_match = re.search(r'\s[a-dA-D]\s*[\.)]\s', text)
            if next_match:
                text = text[:next_match.start()].strip()
            if text and len(text) > 1 and text.lower() not in seen:
                seen.add(text.lower())
                options.append({'letter': letter.upper(), 'text': text})
        i += 2
    return options


def extract_options_from_lines(slide):
    """Extract options where each option is on its own line starting with a letter."""
    options = []
    lines = slide.split('\n')
    for line in lines:
        line = clean_text(line)
        m = re.match(r'^([a-dA-D])\s*[\.)]\s*(.+)$', line)
        if m:
            text = clean_text(m.group(2))
            if text and text.lower() not in [o.lower() for o in options]:
                options.append(text)
    return options


def extract_options(slide):
    """Extract multiple-choice options from slide text."""
    # First try line-by-line options
    options = extract_options_from_lines(slide)
    if len(options) >= 2:
        return [{'letter': chr(65 + i), 'text': t} for i, t in enumerate(options)]

    # Then try inline options
    options = extract_options_inline(slide)
    if len(options) >= 2:
        return options

    return []


def remove_options_from_text(q_text, options):
    """Strip option text from the end of question text."""
    if not options:
        return q_text
    # Sort by length descending to remove longer matches first
    opt_texts = sorted([o['text'] for o in options if len(o['text']) > 3], key=len, reverse=True)
    for opt in opt_texts:
        q_text = re.sub(
            r'\s*[a-dA-D]\s*[\.)]\s*' + re.escape(opt) + r'\s*$',
            '', q_text,
            flags=re.IGNORECASE,
        )
    return clean_text(q_text)


def extract_questions_from_md(filepath):
    """Parse a single markdown file and return a list of question dicts."""
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    filename = os.path.basename(filepath)
    topic_name, category = TOPIC_MAP.get(filename, (filename.replace('.md', ''), 'aptitude'))

    # Split by slide separators
    slides = re.split(r'<!--\s*Slide number:\s*\d+\s*-->', content)

    questions = []
    q_id = 1

    for slide in slides:
        slide = strip_headers(slide)
        if not slide or len(slide) < 8:
            continue

        # Remove image placeholders
        slide = re.sub(r'!\[.*?\]\(.*?\)', '', slide)
        slide = clean_text(slide)
        if not slide or len(slide) < 8:
            continue

        # Skip multi-part questions (contain roman numeral sub-parts like ii., iii.)
        if re.search(r'\b(ii|iii|iv|v)\.\s', slide):
            continue

        # Skip pure header/concept slides
        if slide.lower() in ('question', 'solution', 'concept', 'directions', 'master rules'):
            continue

        # Try to find question number + text pattern
        q_match = re.match(r'^(\d+)\s*[\.)]\s*(.+)$', slide, re.DOTALL)
        q_num = None
        if q_match:
            q_num = q_match.group(1)
            q_text = q_match.group(2).strip()
        else:
            q_text = slide

        # Extract options
        options = extract_options(slide)

        # Remove options from question text
        q_text = remove_options_from_text(q_text, options)
        q_text = clean_text(q_text)

        if not q_text or len(q_text) < 15:
            continue

        # Skip topic title headings
        if q_text.lower() == topic_name.lower():
            continue
        # Skip short header-like texts
        if len(q_text.split()) <= 3 and topic_name.lower() in q_text.lower():
            continue

        if not options:
            questions.append({
                'id': f'Q_{topic_name.replace(" ", "_")}_{q_id}',
                'topic': topic_name,
                'subtopic': None,
                'category': category,
                'questionText': q_text,
                'options': [],
                'correctAnswer': None,
                'explanation': None,
                'difficulty': 'Medium',
                'sourceFile': filename,
                'sourceQuestionNumber': q_num,
                'needsReview': True,
                'aiGenerated': False,
            })
        else:
            questions.append({
                'id': f'Q_{topic_name.replace(" ", "_")}_{q_id}',
                'topic': topic_name,
                'subtopic': None,
                'category': category,
                'questionText': q_text,
                'options': [o['text'] for o in options],
                'correctAnswer': None,
                'explanation': None,
                'difficulty': 'Medium',
                'sourceFile': filename,
                'sourceQuestionNumber': q_num,
                'needsReview': True,
                'aiGenerated': False,
            })
        q_id += 1

    return questions


def load_reasoning_questions():
    """Load the existing reasoning_questions.json and convert to our schema."""
    with open('reasoning_questions.json', 'r', encoding='utf-8') as f:
        data = json.load(f)

    converted = []
    for q in data:
        options = [o['text'] for o in q.get('options', [])]
        correct_idx = q.get('correctIndex')
        correct_answer = options[correct_idx] if correct_idx is not None and options else None

        converted.append({
            'id': f"REASON_{q.get('id', '')}",
            'topic': q.get('topic', 'Reasoning'),
            'subtopic': q.get('section', None),
            'category': 'reasoning',
            'questionText': q.get('question', ''),
            'options': options,
            'correctAnswer': correct_answer,
            'explanation': q.get('explanation', None),
            'difficulty': 'Medium',
            'sourceFile': 'reasoning_questions.json',
            'sourceQuestionNumber': q.get('id', None),
            'needsReview': False,
            'aiGenerated': False,
        })

    return converted


def main():
    all_questions = []

    # Parse all aptitude markdown files
    md_files = sorted(glob.glob(os.path.join(SOURCE_DIR, '*.md')))
    print(f'Found {len(md_files)} markdown files in {SOURCE_DIR}')

    topic_counts = defaultdict(int)
    for filepath in md_files:
        qs = extract_questions_from_md(filepath)
        topic_counts[os.path.basename(filepath)] = len(qs)
        all_questions.extend(qs)
        print(f'  {os.path.basename(filepath)}: {len(qs)} questions')

    # Load existing reasoning questions
    reasoning_qs = load_reasoning_questions()
    print(f'\nLoaded {len(reasoning_qs)} reasoning questions from reasoning_questions.json')
    all_questions.extend(reasoning_qs)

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
        unique_questions.append(q)

    print(f'\nTotal questions: {len(all_questions)}')
    print(f'Duplicates removed: {duplicates}')
    print(f'Unique questions: {len(unique_questions)}')

    # Count by topic
    topic_stats = defaultdict(int)
    for q in unique_questions:
        topic_stats[q['topic']] += 1
    print('\nQuestions by topic:')
    for t, c in sorted(topic_stats.items()):
        print(f'  {t}: {c}')

    # Count needs_review
    needs_review = sum(1 for q in unique_questions if q['needsReview'])
    verified = sum(1 for q in unique_questions if not q['needsReview'])
    print(f'\nVerified answers: {verified}')
    print(f'Needs review: {needs_review}')

    # Save question bank
    output = {
        'generatedAt': '2026-12-04',
        'totalQuestions': len(unique_questions),
        'verifiedAnswers': verified,
        'needsReview': needs_review,
        'topics': dict(topic_stats),
        'questions': unique_questions,
    }

    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    # Also copy to client/src/data
    client_output = 'client/src/data/questionBank.json'
    with open(client_output, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f'\nSaved to {OUTPUT_FILE} and {client_output}')


if __name__ == '__main__':
    main()

const fs = require('fs');
const path = require('path');
const Question = require('../models/Question');
const Topic = require('../models/Topic');

/**
 * Parse a slide-export Markdown file into an array of raw question objects.
 *
 * Source files are slide decks with markers:
 *   <!-- Slide number: N -->
 *   ![...](PictureN.jpg)
 *   date stamps and page numbers (noise)
 *   "THE END"
 *
 * Questions look like:
 *   1. Question text
 *      a. option
 *      b. option
 * ...
 *   A. option
 *   B. option
 *
 * Some files place multiple options on one line, tab-separated:
 *   a. 84         b. 87         c. 81          d. 83
 *
 * Returns { questions: [...], file, stats }
 */
function parseMarkdownFile(filePath) {
  const sourceFile = path.basename(filePath);
  const raw = fs.readFileSync(filePath, 'utf8');

  // Detect topic title: prefer "# Heading", else first meaningful line
  const topicMatch = raw.match(/^#\s+(.+)$/m);
  let topicFromHeading = topicMatch ? topicMatch[1].trim() : null;
  if (!topicFromHeading) {
    const firstMeaningful = raw
      .split('\n')
      .map((l) => l.trim())
      .find(
        (l) =>
          l &&
          !l.startsWith('<!--') &&
          !l.startsWith('![[') &&
          !l.startsWith('![') &&
          !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(l) &&
          !/^\d+$/.test(l) &&
          l.toLowerCase() !== 'the end'
      );
    topicFromHeading = firstMeaningful || null;
  }
  // Clean topic name: remove control chars / odd whitespace (e.g. form feeds in headings)
  if (topicFromHeading) {
    topicFromHeading = topicFromHeading
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ') // control chars
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Remove slide markers and image reference lines
  let content = raw
    .replace(/^#{1,6}\s+.*$/gm, '') // markdown headings (topic titles)
    .replace(/<!--[\s\S]*?-->/g, '') // HTML comments (slide numbers)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // image references
    .replace(/THE END/g, '')
    .replace(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/g, '') // date stamps like 6/11/2026
    .replace(/\b\d{1,2}\s*$/gm, '') // stray page numbers at line end
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // Split into logical blocks separated by blank lines, but keep question+options together.
  // We'll process line by line.

  const lines = content.split('\n');
  const questions = [];
  let current = null;
  let currentTopic = topicFromHeading;
  let currentSubtopic = null;

  const optionLineRegex = /^\s*([a-dA-D])[\.\)]\s*(.*)$/;
  const questionStartRegex = /^\s*(\d{1,3})[\.\)]\s*(.*)$/;
  const sectionHeadingRegex = /^(Instalments|Installments)\s*$/i;

  const flushCurrent = () => {
    if (current) {
      questions.push(finalizeQuestion(current));
      current = null;
    }
  };

  const finalizeQuestion = (q) => {
    // Trim options text
    q.options = (q.options || []).map((o) => ({ text: o.text.trim(), isCorrect: false }));
    // Determine question type
    q.questionType = q.options && q.options.length > 0 ? 'MCQ' : 'NUMERICAL';
    q.sourceFile = sourceFile;
    q.verificationStatus = 'pending';
    q.aiGenerated = false;
    // Infer subtopic from headings encountered
    q.subtopic = currentSubtopic || null;
    // correctAnswer is intentionally left unset at import time; admin verifies and sets it.
    return q;
  };

  const addOption = (text) => {
    if (!current) return;
    const m = text.match(optionLineRegex);
    if (m) {
      current.options = current.options || [];
      current.options.push({ letter: m[1].toUpperCase(), text: m[2].trim(), isCorrect: false });
    }
  };

  const looksLikeNewQuestion = (t) => {
    // Strong signal that a fresh question block is starting (capitalized + question words)
    return /^[A-Z]/.test(t) && (/\?\s*$/.test(t) || /probability|what is|how many|find the|what will|what is the|in what/i.test(t));
  };

  let prevWasBlank = true;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Detect section heading
    if (sectionHeadingRegex.test(line.trim())) {
      currentSubtopic = line.trim();
      prevWasBlank = false;
      continue;
    }

    // Skip empty lines and obvious noise
    const trimmed = line.trim();
    if (!trimmed) {
      prevWasBlank = true;
      continue;
    }
    if (/^\d+$/.test(trimmed)) continue; // lone page number
    if (/^(6\/11\/2026|5\/14\/2026|5\/20\/2026)$/.test(trimmed)) continue;
    // Standalone slide header words that carry no question data (with optional colon/punctuation)
    if (/^(Question|Solution|Concept):?\s*$/i.test(trimmed)) continue;
    // The topic title line itself (appears without # in some files) is noise, not a question
    if (topicFromHeading && trimmed.toLowerCase() === topicFromHeading.toLowerCase()) continue;

    // Check if this line starts a new question (numeric prefix, e.g. "1. ...")
    const qm = line.match(questionStartRegex);
    if (qm) {
      flushCurrent();
      prevWasBlank = false;
      const qNum = currentSubtopic ? `${currentSubtopic}-${qm[1]}` : qm[1];
      current = {
        sourceQuestionNumber: qNum,
        questionText: qm[2].trim(),
        options: [],
        difficulty: 'Medium',
        flags: { incomplete: false, ocrSuspected: false, reviewReason: '' },
      };
      // After question number, the rest of the line may hold options (same-line multiples)
      const rest = qm[2].trim();
      // If the rest looks like options already (starts with option letter), parse inline
      if (/^[a-dA-D][\.\)]/.test(rest)) {
        parseInlineOptions(rest, current);
      }
      continue;
    }

    // If we are inside a question and this line looks like a fresh question after a blank line,
    // close the current question and start a new one (handles non-numbered files like Probability).
    if (current && prevWasBlank && looksLikeNewQuestion(trimmed)) {
      flushCurrent();
      current = {
        sourceQuestionNumber: null,
        questionText: trimmed,
        options: [],
        difficulty: 'Medium',
        flags: { incomplete: false, ocrSuspected: false, reviewReason: '' },
      };
      prevWasBlank = false;
      continue;
    }

    // FALLBACK: some files (e.g. Probability) number questions implicitly.
    // If we are not inside a question and this line is not an option, start a new question.
    if (!current && !optionLineRegex.test(line) && !/^[a-dA-D][\.\)]/.test(trimmed)) {
      flushCurrent();
      current = {
        sourceQuestionNumber: null, // will be assigned on finalize
        questionText: trimmed,
        options: [],
        difficulty: 'Medium',
        flags: { incomplete: false, ocrSuspected: false, reviewReason: '' },
      };
      prevWasBlank = false;
      continue;
    }

    // If we are inside a question, accumulate text or options
    if (current) {
      prevWasBlank = false;
      // Check if this line is an option line
      if (optionLineRegex.test(line)) {
        addOption(line);
      } else if (/^[a-dA-D][\.\)]/.test(trimmed)) {
        // Inline multiple options on this line
        parseInlineOptions(trimmed, current);
      } else {
        // Continuation of question text
        current.questionText = (current.questionText + ' ' + trimmed).trim();
      }
    }
  }
  flushCurrent();

  // Post-process: assign fallback question numbers (sequence within file) and detect missing options
  let seq = 0;
  questions.forEach((q) => {
    if (!q.sourceQuestionNumber) {
      seq += 1;
      q.sourceQuestionNumber = `auto-${seq}`;
    }
    if (!q.options || q.options.length === 0) {
      q.flags.incomplete = true;
      q.flags.reviewReason = 'Missing answer options in source';
    }
    // Detect OCR-suspected patterns
    const joined = q.options.map((o) => o.text).join(' ');
    if (/\bRs\.\s*Rs\./.test(joined)) q.flags.ocrSuspected = true;
    if (/quals/.test(q.questionText)) q.flags.ocrSuspected = true;
  });

  const stats = {
    total: questions.length,
    withOptions: questions.filter((q) => q.options && q.options.length > 0).length,
    withoutOptions: questions.filter((q) => (!q.options || q.options.length === 0)).length,
  };

  return { questions, sourceFile, topicFromHeading, stats };
}

/**
 * Parse inline multiple options on a single line, e.g.
 * "a. 84         b. 87         c. 81          d. 83"
 */
function parseInlineOptions(text, current) {
  const tokenRegex = /([a-dA-D])[\.\)]\s*/g;
  const parts = text.split(tokenRegex);
  // parts[0] is leading text (before first option)
  let currentLetter = null;
  let currentText = '';
  for (let k = 1; k < parts.length; k += 2) {
    const letter = parts[k];
    const following = parts[k + 1] || '';
    if (currentLetter !== null) {
      current.options = current.options || [];
      current.options.push({
        letter: currentLetter.toUpperCase(),
        text: currentText.trim(),
        isCorrect: false,
      });
    }
    currentLetter = letter;
    currentText = following;
  }
  if (currentLetter !== null) {
    current.options = current.options || [];
    current.options.push({
      letter: currentLetter.toUpperCase(),
      text: currentText.trim(),
      isCorrect: false,
    });
  }
}

/**
 * Import all parsed questions into the database, creating topics as needed.
 */
async function importQuestions(filePaths, options = {}) {
  const { dryRun = false } = options;
  const results = [];

  for (const filePath of filePaths) {
    const parsed = parseMarkdownFile(filePath);
    let topic = null;
    if (parsed.topicFromHeading) {
      topic = await Topic.findOne({ name: parsed.topicFromHeading });
      if (!topic && !dryRun) {
        topic = await Topic.create({
          name: parsed.topicFromHeading,
          description: `Questions imported from ${parsed.sourceFile}`,
        });
      }
    }

    let imported = 0;
    if (!dryRun && topic) {
      const docs = parsed.questions.map((q) => ({
        ...q,
        topicId: topic._id,
        correctAnswer: undefined,
      }));
      if (docs.length) {
        const res = await Question.insertMany(docs, { ordered: false });
        imported = res && res.insertedCount ? res.insertedCount : docs.length;
        await Topic.findByIdAndUpdate(topic._id, {
          $set: { questionCount: imported },
        });
      }
    }

    results.push({
      file: parsed.sourceFile,
      topic: parsed.topicFromHeading,
      parsed: parsed.stats,
      imported,
    });
  }

  return results;
}

module.exports = { parseMarkdownFile, importQuestions };

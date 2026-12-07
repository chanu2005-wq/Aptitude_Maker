/**
 * Compare a selected answer to a verified correctAnswer.
 * Handles units (years/days), currency prefixes, and close numeric values.
 */
function normalizeAnswer(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .toLowerCase()
    .replace(/rs\.?/g, '')
    .replace(/,/g, '')
    .replace(/\b(years?|days?|hrs?|hours?|months?)\b/g, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function parseNumeric(value) {
  const n = String(value)
    .replace(/,/g, '')
    .match(/-?\d+(\.\d+)?/);
  return n ? parseFloat(n[0]) : NaN;
}

function answersMatch(selected, correct) {
  if (selected === null || selected === undefined || selected === '') return false;
  if (correct === null || correct === undefined || correct === '') return false;

  const a = normalizeAnswer(selected);
  const b = normalizeAnswer(correct);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;

  const na = parseNumeric(selected);
  const nb = parseNumeric(correct);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && Math.abs(na - nb) < 0.05) {
    return true;
  }
  return false;
}

function findMatchingOption(options, correctAnswer) {
  if (!options || !options.length) return null;
  return options.find((o) => answersMatch(o.text, correctAnswer)) || null;
}

function sanitizeQuestion(question, { includeAnswers = false } = {}) {
  const q = question.toObject ? question.toObject() : { ...question };
  const options = (q.options || []).map((o) => {
    const { isCorrect, ...rest } = o;
    if (includeAnswers) return o;
    return rest;
  });
  if (!includeAnswers) {
    delete q.correctAnswer;
    delete q.explanation;
    delete q.stepByStepSolution;
    delete q.verifiedBy;
  }
  return { ...q, options: options.length ? options : undefined };
}

module.exports = { normalizeAnswer, answersMatch, findMatchingOption, sanitizeQuestion };

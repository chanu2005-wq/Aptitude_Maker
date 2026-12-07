const Question = require('../models/Question');
const { ANSWER_KEYS } = require('../scripts/correctAnswers');
const { findMatchingOption } = require('../utils/scoring');

/**
 * Apply independently derived answer keys to imported questions.
 * Approves a question only when:
 *   - NUMERICAL: a derived key exists
 *   - MCQ: a derived key matches one of the existing options
 * Does not invent options or overwrite source wording.
 */
async function applyAnswerKeys({ verifiedBy = null } = {}) {
  const stats = { matched: 0, pending: 0, missingKey: 0 };

  for (const key of ANSWER_KEYS) {
    const question = await Question.findOne({
      sourceFile: key.sourceFile,
      sourceQuestionNumber: String(key.sourceQuestionNumber),
      aiGenerated: false,
    });
    if (!question) {
      stats.missingKey += 1;
      continue;
    }

    const options = question.options || [];
    if (options.length) {
      const match = findMatchingOption(options, key.correctAnswer);
      if (!match) {
        question.verificationStatus = 'pending';
        question.verificationNotes = `Derived answer "${key.correctAnswer}" did not match any option; left for admin review.`;
        question.correctAnswer = key.correctAnswer;
        question.flags = {
          ...(question.flags || {}),
          reviewReason: question.flags?.reviewReason || 'Answer key did not match an option',
        };
        await question.save();
        stats.pending += 1;
        continue;
      }
      question.options = options.map((o) => ({
        text: o.text,
        isCorrect: answersEqualText(o.text, match.text),
      }));
      question.correctAnswer = match.text;
    } else {
      question.correctAnswer = key.correctAnswer;
    }

    question.verificationStatus = 'approved';
    question.verificationNotes = 'Answer derived independently from source question text.';
    question.verifiedAt = new Date();
    if (verifiedBy) question.verifiedBy = verifiedBy;
    await question.save();
    stats.matched += 1;
  }

  stats.stillPending = await Question.countDocuments({ verificationStatus: 'pending' });
  stats.approved = await Question.countDocuments({ verificationStatus: 'approved' });
  return stats;
}

function answersEqualText(a, b) {
  return String(a).trim() === String(b).trim();
}

module.exports = { applyAnswerKeys };

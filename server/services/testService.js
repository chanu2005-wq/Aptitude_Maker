const Question = require('../models/Question');
const Topic = require('../models/Topic');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Generate a test question set: pick verified questions from selected topics,
 * apply difficulty filter, count, and ordering.
 */
const buildQuestionSet = async ({
  topicIds,
  numberOfQuestions,
  difficulty = 'Mixed',
  questionOrder = 'random',
  questionType = 'MIXED',
  excludeIds = [],
}) => {
  const match = {
    _id: { $nin: excludeIds },
    isActive: true,
    verificationStatus: 'approved',
  };

  if (topicIds && topicIds.length) {
    match.topicId = { $in: topicIds };
  }

  if (difficulty && difficulty !== 'Mixed') {
    match.difficulty = difficulty;
  }

  if (questionType !== 'MIXED') {
    match.questionType = questionType;
  }

  const questions = await Question.find(match).lean();

  if (questions.length === 0) {
    return { questions: [], count: 0 };
  }

  // Shuffle if random
  let ordered = questionOrder === 'random' ? shuffle(questions) : questions;

  // Cap to requested count
  if (numberOfQuestions && ordered.length > numberOfQuestions) {
    ordered = ordered.slice(0, numberOfQuestions);
  }

  return { questions: ordered, count: ordered.length };
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

module.exports = { buildQuestionSet };

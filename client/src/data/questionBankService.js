/**
 * Question Bank Service
 * Loads questions from the structured question bank JSON.
 * Used in demo mode (VITE_DEMO_MODE=true) to serve questions without backend.
 */

import questionBank from './questionBank.json'

/**
 * Get all unique topics from the question bank with question counts.
 * Returns array of { _id, name, category, questionCount }
 */
export function getTopics() {
  const topicMap = new Map()

  for (const q of questionBank.questions) {
    const key = q.topic
    const existing = topicMap.get(key)
    if (existing) {
      existing.questionCount += 1
    } else {
      topicMap.set(key, {
        _id: key,
        name: key,
        category: q.category || 'aptitude',
        questionCount: 1,
      })
    }
  }

  return Array.from(topicMap.values())
}

/**
 * Get questions for a specific topic.
 * @param {string} topicId - topic name or id
 * @param {number} limit - max questions to return
 * @param {boolean} verified - if true, only return questions with verified answers
 * @returns {Array} questions matching the criteria
 */
export function getQuestions(topicId, limit = 100, verified = false) {
  let filtered = questionBank.questions.filter((q) => q.topic === topicId)

  if (verified) {
    filtered = filtered.filter((q) => !q.needsReview && q.correctAnswer != null)
  }

  // Shuffle for random practice
  const shuffled = [...filtered].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, limit)
}

/**
 * Get a single question by ID.
 */
export function getQuestionById(questionId) {
  return questionBank.questions.find((q) => q.id === questionId) || null
}

/**
 * Check an answer for a question.
 * @returns {Object} { correct: boolean, correctAnswer: string, explanation: string|null }
 */
export function checkAnswer(questionId, selectedAnswer) {
  const q = getQuestionById(questionId)
  if (!q) {
    return { correct: false, correctAnswer: null, explanation: null }
  }

  const isCorrect = q.correctAnswer != null && String(q.correctAnswer).trim() === String(selectedAnswer).trim()
  return {
    correct: isCorrect,
    correctAnswer: q.correctAnswer || null,
    explanation: q.explanation || null,
  }
}

/**
 * Get all questions (for admin view).
 */
export function getAllQuestions() {
  return questionBank.questions
}

/**
 * Get question bank metadata.
 */
export function getMeta() {
  return {
    totalQuestions: questionBank.totalQuestions,
    verifiedAnswers: questionBank.verifiedAnswers,
    needsReview: questionBank.needsReview,
    topics: questionBank.topics,
  }
}

export default {
  getTopics,
  getQuestions,
  getQuestionById,
  checkAnswer,
  getAllQuestions,
  getMeta,
}

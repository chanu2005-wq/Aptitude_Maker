const Question = require('../models/Question');
const asyncHandler = require('../utils/asyncHandler');
const { explainSolution, isConfigured: aiIsConfigured } = require('../services/aiService');
const { isConfigured: geminiIsConfigured, modelName } = require('../services/geminiClient');

exports.getStatus = (req, res) => {
  // The /api/chat/status endpoint reflects Gemini configuration (Formula Assistant).
  const configured = geminiIsConfigured();
  res.json({ success: true, configured, model: modelName() });
};

exports.explain = asyncHandler(async (req, res) => {
  const { questionId } = req.body;
  const question = await Question.findById(questionId).populate('topicId', 'name');
  if (!question) {
    return res.status(404).json({ success: false, message: 'Question not found' });
  }
  if (question.verificationStatus !== 'approved') {
    return res.status(400).json({ success: false, message: 'Question is not available' });
  }

  if (question.stepByStepSolution) {
    return res.json({
      success: true,
      source: 'verified_solution',
      data: question.stepByStepSolution,
      aiGenerated: false,
    });
  }

  if (!isConfigured) {
    return res.json({
      success: true,
      source: 'unavailable',
      aiGenerated: false,
      data: question.explanation || 'No stored solution is available, and the AI assistant is not configured.',
    });
  }

  const result = await explainSolution({
    questionText: question.questionText,
    correctAnswer: question.correctAnswer,
    topic: question.topicId?.name,
  });
  if (!result.success) {
    return res.status(502).json({ success: false, message: 'AI request failed', error: result.error });
  }
  const text = result.data?.choices?.[0]?.message?.content || '';
  res.json({
    success: true,
    source: 'ai',
    aiGenerated: true,
    data: text,
  });
});

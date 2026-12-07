const mongoose = require('mongoose');

const mockTestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    title: { type: String, trim: true, default: 'Mock Test' },
    dailyTestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DailyTest',
      index: true,
      default: null,
    },
    selectedTopics: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
        required: true,
      },
    ],
    subtopics: [String],
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ], // ordered list of questions actually served
    numberOfQuestions: { type: Number, required: true },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Mixed'],
      default: 'Mixed',
    },
    durationMinutes: { type: Number, required: true },
    questionOrder: {
      type: String,
      enum: ['sequential', 'random'],
      default: 'sequential',
    },
    questionType: {
      type: String,
      enum: ['MCQ', 'NUMERICAL', 'MIXED'],
      default: 'MIXED',
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'expired', 'auto_submitted'],
      default: 'in_progress',
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
    timeLimitEnforced: { type: Boolean, default: true },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
        selectedAnswer: { type: mongoose.Schema.Types.Mixed, default: null },
        markedForReview: { type: Boolean, default: false },
        isAnswered: { type: Boolean, default: false },
        timeSpentSeconds: { type: Number, default: 0 },
      },
    ],
    score: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
    incorrectAnswers: { type: Number, default: 0 },
    unattempted: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
    totalScore: { type: Number, default: 0 },
    timeTakenSeconds: { type: Number, default: 0 },
    topicWisePerformance: { type: mongoose.Schema.Types.Mixed, default: {} },
    review: { type: mongoose.Schema.Types.Mixed, default: [] },
    aiInsights: { type: String, default: '' },
  },
  { timestamps: true }
);

mockTestSchema.index({ userId: 1, status: 1, createdAt: -1 });
mockTestSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('MockTest', mockTestSchema);

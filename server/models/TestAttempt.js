const mongoose = require('mongoose');

const testAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    dailyTestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DailyTest',
      index: true,
    },
    mockTestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MockTest',
      index: true,
    },
    date: { type: String, index: true },
    score: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
    incorrectAnswers: { type: Number, default: 0 },
    unattempted: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
    timeTakenSeconds: { type: Number, default: 0 },
    numberOfQuestions: { type: Number, default: 0 },
    submittedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

testAttemptSchema.index({ userId: 1, date: -1 });
testAttemptSchema.index({ userId: 1, dailyTestId: 1 });

module.exports = mongoose.model('TestAttempt', testAttemptSchema);

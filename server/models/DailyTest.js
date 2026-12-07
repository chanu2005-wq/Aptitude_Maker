const mongoose = require('mongoose');

const dailyTestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    date: {
      type: String, // YYYY-MM-DD in user's configured timezone
      required: [true, 'Date is required'],
      index: true,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    title: { type: String, trim: true, default: "Today's Mock Test" },
    selectedTopics: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
      },
    ],
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ], // ordered, fixed set served that day
    numberOfQuestions: { type: Number, required: true, default: 25 },
    durationMinutes: { type: Number, required: true, default: 30 },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Mixed'],
      default: 'Mixed',
    },
    status: {
      type: String,
      enum: ['generated', 'started', 'submitted', 'expired'],
      default: 'generated',
      index: true,
    },
    generatedAt: { type: Date, default: Date.now },
    startedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

// One daily test per user per calendar date (timezone-aware)
dailyTestSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyTest', dailyTestSchema);

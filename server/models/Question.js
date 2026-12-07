const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    isCorrect: { type: Boolean, default: false },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: [true, 'Topic is required'],
      index: true,
    },
    subtopic: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    options: {
      type: [optionSchema],
      default: undefined, // undefined => numerical-answer type; [] => MCQ
    },
    correctAnswer: {
      type: mongoose.Schema.Types.Mixed,
      required: false, // set only after admin verification; never fabricated on import
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
    },
    stepByStepSolution: {
      type: String,
      trim: true,
      default: '',
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Mixed'],
      default: 'Medium',
      index: true,
    },
    questionType: {
      type: String,
      enum: ['MCQ', 'NUMERICAL'],
      default: 'MCQ',
      index: true,
    },
    sourceFile: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    sourceQuestionNumber: {
      type: String,
      trim: true,
      default: null,
    },
    sourceSlide: {
      type: Number,
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    verificationNotes: {
      type: String,
      trim: true,
      default: '',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    aiGenerated: {
      type: Boolean,
      default: false,
      index: true,
    },
    // AI enrichment fields (Part E). Only the enrichment service writes these;
    // human-entered values are never overwritten.
    formula_used: {
      type: String,
      trim: true,
      default: null,
    },
    tags: [{ type: String, trim: true }],
    ai_filled_fields: [{ type: String, trim: true }],
    ai_confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },
    needs_review: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    flags: {
      duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', default: null },
      ocrSuspected: { type: Boolean, default: false },
      incomplete: { type: Boolean, default: false },
      reviewReason: { type: String, trim: true, default: '' },
      needsVisual: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

questionSchema.index({ topicId: 1, sourceFile: 1, sourceQuestionNumber: 1 });
questionSchema.index({ questionText: 'text' });

module.exports = mongoose.model('Question', questionSchema);

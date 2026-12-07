const mongoose = require('mongoose');

const chatFeedbackSchema = new mongoose.Schema(
  {
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage',
      required: true,
      index: true,
    },
    rating: {
      type: String,
      enum: ['up', 'down'],
      required: true,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

chatFeedbackSchema.index({ messageId: 1, rating: 1 });

module.exports = mongoose.model('ChatFeedback', chatFeedbackSchema);

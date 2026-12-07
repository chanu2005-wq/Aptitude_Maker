const mongoose = require('mongoose')

const aiEnrichmentLogSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
      index: true,
    },
    field: {
      type: String,
      required: true,
    },
    old_value: mongoose.Schema.Types.Mixed,
    new_value: mongoose.Schema.Types.Mixed,
    model: {
      type: String,
      required: true,
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
)

aiEnrichmentLogSchema.index({ questionId: 1, field: 1 })

module.exports = mongoose.model('AiEnrichmentLog', aiEnrichmentLogSchema)

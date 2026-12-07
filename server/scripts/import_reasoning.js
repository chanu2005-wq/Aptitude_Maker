/**
 * One-time script to import reasoning_questions.json into the database.
 * Maps the parser output to the Question schema and uses existing Reasoning Topics.
 */
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Connect to DB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/aptitude_maker';

async function importReasoning() {
  await mongoose.connect(MONGODB_URI);

  // Fetch all existing topics from DB
  const Topic = mongoose.model('Topic');
  const allTopics = await Topic.find({}, { name: 1, _id: 1 }).lean();

  const topicMap = {};
  allTopics.forEach(t => {
    if (t.name) {
      topicMap[t.name] = t._id;
    }
  });

  // Ensure all required Reasoning topics exist
  const requiredTopicNames = [
    "Data Sufficiency & Interpretation",
    "Arrangements",
    "Logical Deductions",
    "Puzzles & Coding",
    "Time & Logic",
    "Syllogism",
    "Data Interpretation",
    "Coding-Decoding",
    "Logical Combinations",
    "Logical Sequence",
    "Calendar",
    "Blood Relations",
    "Direction Sense",
    "Seating Arrangement",
    "Number Series",
    "Clock",
    "Classification",
    "Series",
  ];

  for (const name of requiredTopicNames) {
    if (!topicMap[name]) {
      const newTopic = await Topic.create({ name, description: 'Reasoning section' });
      topicMap[name] = newTopic._id;
    }
  }

  // Load parsed questions from JSON
  const jsonPath = path.join(__dirname, '..', '..', 'reasoning_questions.json');
  if (!fs.existsSync(jsonPath)) {
    console.error(`File not found: ${jsonPath}`);
    await mongoose.connection.close();
    return;
  }
  const rawData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const questions = rawData; // array of question objects

  // Import each question
  let inserted = 0;
  let skipped = 0;

  for (const q of questions) {
    // Map topic - use the section name as topic
    const topicName = q.topic;
    let topicId = topicMap[topicName];

    if (!topicId) {
      // Create the topic if it doesn't exist
      const newTopic = await Topic.create({ name: topicName, description: 'Reasoning section' });
      topicMap[topicName] = newTopic._id;
      topicId = newTopic._id;
    }

    // Build question object for MongoDB
    const questionDoc = {
      topicId: topicId,
      questionText: q.question,
      options: q.options, // already has {text, isCorrect}
      correctAnswer: q.correctIndex, // store the index (0-based)
      explanation: q.explanation || '',
      difficulty: 'Medium',
      questionType: 'MCQ',
      sourceFile: 'reasoning.md',
      sourceQuestionNumber: q.id,
      verificationStatus: 'approved', // independently derived answer keys
      flags: {
        needsVisual: q.needsVisual || false,
      },
    };

    // Check if question already exists (by sourceQuestionNumber + topicId)
    const existing = await Question.findOne({
      sourceQuestionNumber: q.id,
      topicId: topicId,
    });

    if (existing) {
      skipped++;
      continue;
    }

    await Question.create(questionDoc);
    inserted++;
  }

  // Update topic question counts
  for (const [name, topicId] of Object.entries(topicMap)) {
    if (topicId) {
      const count = await Question.countDocuments({ topicId: topicId });
      await Topic.findByIdAndUpdate(topicId, { questionCount: count }, { new: true });
    }
  }

  const total = await Question.countDocuments({ sourceFile: 'reasoning.md' });
  console.log(`[reasoning-import] Inserted: ${inserted}, Already existed: ${skipped}, Total in DB: ${total}`);

  await mongoose.connection.close();
  console.log('[reasoning-import] Done');
}

importReasoning().catch((err) => {
  console.error('[reasoning-import] Error:', err);
  process.exit(1);
});
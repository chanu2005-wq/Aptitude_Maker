const mongoose = require('mongoose');
const config = require('./config/config');
const connectDB = require('./config/db');
const { ensureAdmin } = require('./scripts/ensureAdmin');
const Topic = require('./models/Topic');
const Question = require('./models/Question');
const { importQuestions } = require('./services/questionImportService');
const { applyAnswerKeys } = require('./services/applyAnswerKeys');

const path = require('path');
const mdDir = path.join(__dirname, '..', 'markitdown');
const files = [
  path.join(mdDir, 'Problems on Ages.md'),
  path.join(mdDir, 'Averages.md'),
  path.join(mdDir, 'Percentages.md'),
  path.join(mdDir, 'Simple Interest.md'),
  path.join(mdDir, 'Compound Interest.md'),
  path.join(mdDir, 'Time and work.md'),
  path.join(mdDir, 'Probability.md'),
  path.join(mdDir, 'Pipes and Cistern.md'),
  path.join(mdDir, 'Allegation and mixture.md'),
  path.join(mdDir, 'Permutation & Combination.md'),
  path.join(mdDir, 'Mensuration-2D.md'),
  path.join(mdDir, 'Mensuration-3D.md'),
  path.join(mdDir, 'Boats & streams & race and games.md'),
  path.join(mdDir, 'Partnership.md'),
  path.join(mdDir, 'Discount.md'),
];

const run = async () => {
  await connectDB();

  // Clear existing dev data (questions & topics only; users are preserved)
  await Question.deleteMany({});
  await Topic.deleteMany({});

  // Ensure the admin account exists (idempotent: never creates duplicates,
  // never overwrites an existing admin's password). Credentials come from
  // ADMIN_EMAIL / ADMIN_PASSWORD env vars with dev-safe defaults.
  const admin = await ensureAdmin();

  // Import questions
  const results = await importQuestions(files, { dryRun: false });
  console.log('[seed] Import results:');
  results.forEach((r) => {
    console.log(`  ${r.file}: topic="${r.topic}", parsed=${JSON.stringify(r.parsed)}, imported=${r.imported}`);
  });

  const keyStats = await applyAnswerKeys({ verifiedBy: admin._id });
  console.log('[seed] Answer keys applied:', keyStats);

  const totalQ = await Question.countDocuments();
  const totalT = await Topic.countDocuments();
  const approved = await Question.countDocuments({ verificationStatus: 'approved' });
  console.log(`[seed] Topics: ${totalT}, Questions: ${totalQ}, Approved: ${approved}`);

  await mongoose.connection.close();
  console.log('[seed] Done');
  process.exit(0);
};

run().catch((err) => {
  console.error('[seed] Error:', err);
  process.exit(1);
});

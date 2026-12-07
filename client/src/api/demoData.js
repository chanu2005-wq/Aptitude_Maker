/**
 * Demo Data Provider Module
 * 
 * This module provides helper functions for creating and managing mock data
 * for the frontend demo mode. It's used by the mocks.js service layer
 * to generate realistic-looking mock data without backend dependencies.
 */

// Topics available for demo use
const TOPICS = [
  { _id: 'T001', name: 'Aptitude', category: 'aptitude', questionCount: 35 },
  { _id: 'T002', name: 'Reasoning', category: 'reasoning', questionCount: 28 },
  { _id: 'T003', name: 'Data Interpretation', category: 'aptitude', questionCount: 25 },
  { _id: 'T004', name: 'Logical Reasoning', category: 'reasoning', questionCount: 22 },
  { _id: 'T005', name: 'Number Series', category: 'aptitude', questionCount: 18 },
  { _id: 'T006', name: 'Coding-Decoding', category: 'reasoning', questionCount: 15 },
  { _id: 'T007', name: 'Data Sufficiency', category: 'reasoning', questionCount: 20 },
  { _id: 'T008', name: 'Blood Relations', category: 'aptitude', questionCount: 12 },
];

/**
 * Generate realistic mock questions based on topic
 */
function generateMockQuestions(topicId) {
  const questionBank = [
    // Aptitude Questions
    { _id: 'Q_APT001', topicId: 'T001', questionText: 'If x + 2 = 5, what is the value of x?', options: ['1', '2', '3', '4'], correctAnswer: '2', explanation: 'Solving the equation gives x = 3' },
    { _id: 'Q_APT002', topicId: 'T001', questionText: 'What is 15% of 200?', options: ['20', '25', '30', '35'], correctAnswer: '30', explanation: '15% of 200 = (15/100) * 200 = 30' },
    { _id: 'Q_APT003', topicId: 'T001', questionText: 'A train travels at 60 km/h. What is its speed in m/s?', options: ['16.67', '16.675', '16.68', '16.7'], correctAnswer: '16.67', explanation: '60 km/h = 60 * 1000 / (3600 * 1000) m/s ≈ 16.67 m/s' },
    { _id: 'Q_APT004', topicId: 'T005', questionText: 'Complete the series: 3, 6, 9, 12, ...', options: ['13', '15', '17', '18'], correctAnswer: '15', explanation: 'The series increments by 3 each time' },
    { _id: 'Q_APT005', topicId: 'T005', questionText: 'A clock shows the time as 4:00. The hour hand of a clock moves from 6 to 7 in one hour. At what time will it move for 10 minutes?', options: ['13 minutes', '12 minutes', '8 minutes', '5 minutes'], correctAnswer: '8 minutes', explanation: 'Hour hand moves 30 degrees per hour, so 1/3 degree per minute' },
    { _id: 'Q_APT006', topicId: 'T001', questionText: 'If A is B\'s brother and C is A\'s sister, what is C to B?', options: ['Brother', 'Sister', 'Niece', 'Cousin'], correctAnswer: 'Niece', explanation: 'C is A\'s sister (female child), so C is B\'s niece' },
    { _id: 'Q_APT007', topicId: 'T001', questionText: 'A man earns $15,000 per year. What is his monthly income?', options: ['$1,250', '$1,300', '$1,400', '$1,500'], correctAnswer: '$1,250', explanation: '$15,000 / 12 = $1,250' },
    { _id: 'Q_APT008', topicId: 'T003', questionText: 'The average of five numbers is 60. What is the sum of these numbers?', options: ['240', '250', '300', '360'], correctAnswer: '300', explanation: 'Average * count = 60 * 5 = 300' },
    { _id: 'Q_APT009', topicId: 'T001', questionText: 'If a number is increased by 25% and then decreased by 20%, what is the net change?', options: ['7%', '8%', '6%', '5%'], correctAnswer: '7%', explanation: '+25% - 20% = +5%, but this is on the new value' },
    { _id: 'Q_APT010', topicId: 'T001', questionText: 'Two trains leave at the same time from stations 60 km apart. They meet in 1 hour and their speeds are in ratio 2:3. What is the difference in their speeds?', options: ['5 km/h', '10 km/h', '15 km/h', '20 km/h'], correctAnswer: '10 km/h', explanation: 'Speed sum = 60/1 = 60, so difference = 60 * 1/3 = 20' },

    // Reasoning Questions
    { _id: 'Q_RSN001', topicId: 'T002', questionText: 'A square has a perimeter of 40 cm. What is its area?', options: ['60', '80', '100', '120'], correctAnswer: '100', explanation: 'Side = 40/4 = 10 cm. Area = 10*10 = 100 sq.cm' },
    { _id: 'Q_RSN002', topicId: 'T004', questionText: 'In the sequence A, B, C, D, what comes next?', options: ['E', 'F', 'G', 'H'], correctAnswer: 'E', explanation: 'The sequence of alphabet letters continues in order' },
    { _id: 'Q_RSN003', topicId: 'T002', questionText: 'A man faces North. He turns 90 degrees left, then 180 degrees right. In which direction is he facing now?', options: ['North', 'South', 'East', 'West'], correctAnswer: 'East', explanation: 'Left turn makes him face West, right turn makes him face East' },
    { _id: 'Q_RSN004', topicId: 'T002', questionText: 'If all flowers are red and all red things are round, then which statement is true?', options: ['All flowers are round', 'All round things are flowers', 'Some red things are flowers', 'None of the above'], correctAnswer: 'Some red things are flowers', explanation: 'If all red things are round, and all flowers are red, some intersection must exist' },
    { _id: 'Q_RSN005', topicId: 'T002', questionText: 'A code uses substitution where A=1, B=2, C=3. How would the word "BAC" be written?', options: ['213', '231', '123', '321'], correctAnswer: '213', explanation: 'Direct substitution: B=2, A=1, C=3' },
    { _id: 'Q_RSN006', topicId: 'T007', questionText: 'Statement 1: The answer is unique. Statement 2: Both statements are sufficient.', options: ['Only Statement 1', 'Only Statement 2', 'Both together', 'Either alone'], correctAnswer: 'Either alone', explanation: 'Standard data sufficiency pattern' },
    { _id: 'Q_RSN007', topicId: 'T004', questionText: 'Find the missing term: 3, 6, 12, ...', options: ['15', '18', '20', '24'], correctAnswer: '18', explanation: 'The series doubles each time (multiply by 2)' },
    { _id: 'Q_RSN008', topicId: 'T002', questionText: 'A clock strikes once at 1 o\'clock, twice at 2 o\'clock, etc. How many times does it strike in 24 hours?', options: ['300', '552', '720', '1440'], correctAnswer: '300', explanation: 'Strikes = sum of hours from 1 to 12 = 78, so 78 * 4 (24-hour cycle) / 12' },

    // Data Interpretation Questions
    { _id: 'Q_DI001', topicId: 'T003', questionText: 'The table shows sales: Jan=50k, Feb=60k, Mar=70k. What is the average monthly sales?', options: ['60000', '62000', '65000', '68000'], correctAnswer: '60000', explanation: '(50+60+70)/3 = 60' },
    { _id: 'Q_DI002', topicId: 'T003', questionText: 'A company has 100 employees. 30% are engineers and 40% are sales staff. What percentage are others?', options: ['20%', '25%', '30%', '35%'], correctAnswer: '20%', explanation: '(100 - 30 - 40) / 100 = 30% = 30 employees' },
    { _id: 'Q_DI003', topicId: 'T003', questionText: 'A bar graph shows population growth. Year 1: 5000, Year 2: 6500. What is the growth percentage?', options: ['8%', '10%', '12%', '15%'], correctAnswer: '10%', explanation: '(6500-5000)/5000 * 100 = 1500/5000 * 100 = 30%' },

    // Number Series Questions
    { _id: 'Q_NRS001', topicId: 'T005', questionText: 'Which number should come next in the series: 2, 4, 8, 16, ...?', options: ['20', '24', '32', '36'], correctAnswer: '32', explanation: 'Multiply by 2 each time' },
    { _id: 'Q_NRS002', topicId: 'T005', questionText: 'Find the next number in the series: 1, 8, 27, 64, ...', options: ['72', '81', '125', '128'], correctAnswer: '125', explanation: 'Cubes of consecutive integers (1³, 2³, 3³, 4³, 5³)' },

    // Blood Relations Questions
    { _id: 'Q_BLD001', topicId: 'T008', questionText: 'If A is B\'s brother and C is A\'s mother, what is C to B?', options: ['Mother', 'Sister', 'Aunt', 'Cousin'], correctAnswer: 'Mother', explanation: 'C is A\'s mother, so she is B\'s mother' },
    { _id: 'Q_BLD002', topicId: 'T008', questionText: 'P is the brother of Q. R is the daughter of S. If Q and S are married, what is R to P?', options: ['Sister', 'Cousin', 'Aunt', 'Brother'], correctAnswer: 'Cousin', explanation: 'R\'s father (S) is P\'s brother-in-law, making R his cousin' },
    { _id: 'Q_BLD003', topicId: 'T008', questionText: 'X is the son of Y\'s sister. How is X to Y?', options: ['Cousin', 'Brother', 'Nephew', 'Niece'], correctAnswer: 'Nephew/Niece', explanation: 'Y\'s sister has a child (X), so X is Y\'s nephew or niece' },
  ];

  // Filter and return questions for the specific topic
  if (!topicId) {
    return questionBank;
  }

  // Find all questions for this topic
  return questionBank.filter(q => q.topicId === topicId);
}

/**
 * Load mock topics from localStorage or generate default ones
 */
export function loadTopics() {
  try {
    const saved = localStorage.getItem('am_topics');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Ignore if localStorage is unavailable
  }

  // Return generated topics
  return TOPICS;
}

/**
 * Load mock questions for a specific topic or all questions
 */
export function loadQuestions(topicId = null) {
  const topics = loadTopics();
  
  if (!topicId) {
    // All questions (simulated from all topics)
    return generateMockQuestions(null);
  }

  // Get questions for this specific topic
  return generateMockQuestions(topicId);
}

/**
 * Simulate question import
 */
export function simulateQuestionImport(data) {
  const newQuestion = {
    _id: `Q_IMP_${Date.now().toString(36).toUpperCase()}`,
    sourceFile: data.source || 'unknown',
    sourceQuestionNumber: data.questionNo,
    topicId: data.topicId || TOPICS[0]._id,
    questionText: data.question_text || '',
    correctAnswer: data.correct_answer || null,
    explanation: data.explanation || null,
  };

  return {
    success: true,
    message: 'Question imported successfully',
    data: newQuestion,
  };
}

/**
 * Simulate topic update
 */
export function simulateTopicUpdate(topicId, updates) {
  const topics = loadTopics();
  const updated = topics.find(t => t._id === topicId);

  if (!updated) {
    // Create new topic
    const newTopic = {
      _id: `T_${Date.now().toString(36).toUpperCase()}`,
      name: updates.name || 'New Topic',
      category: updates.category || 'aptitude',
      questionCount: updates.questionCount || 0,
    };

    topics.push(newTopic);
    return { success: true, data: newTopic };
  }

  // Update existing topic
  Object.assign(updated, updates);

  try {
    localStorage.setItem('am_topics', JSON.stringify(topics));
  } catch {}

  return { success: true, data: updated };
}

/**
 * Simulate mock test creation
 */
export function simulateMockTestCreate(data) {
  const mockTest = {
    _id: `mock_tst_${Date.now().toString(36).toUpperCase()}`,
    title: data.title || 'Mock Test',
    numberOfQuestions: data.numberOfQuestions || 10,
    durationMinutes: data.durationMinutes || 20,
    difficulty: data.difficulty || 'Mixed',
    selectedTopics: data.selectedTopics || [],
    status: 'draft',
    createdAt: new Date().toISOString(),
  };

  return { success: true, data: mockTest };
}

/**
 * Simulate answer selection in exam
 */
export function simulateAnswerSelection(questionId, selectedAnswer) {
  return {
    success: true,
    message: 'Answer saved successfully',
    updatedAnswer: {
      questionId,
      selectedAnswer,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Simulate result submission
 */
export function simulateResultSubmit(testId, answers) {
  const totalQuestions = answers.length;
  const correctAnswers = answers.filter(a => a.selectedAnswer === a.correctAnswer).length;
  const score = Math.round((correctAnswers / totalQuestions) * 100);

  return {
    success: true,
    message: 'Test submitted successfully',
    result: {
      _id: testId,
      total: totalQuestions,
      correctAnswers: correctAnswers,
      incorrectAnswers: totalQuestions - correctAnswers,
      unattempted: 0,
      score: score,
      accuracy: score,
      timeTakenSeconds: answers.length * 90, // Approx 1.5 min per question
    },
  };
}

/**
 * Initialize demo data on first load
 */
export function initializeDemoData() {
  const topics = TOPICS;
  
  // Save to localStorage for persistence
  try {
    localStorage.setItem('am_topics', JSON.stringify(topics));
  } catch {}

  return topics;
}

/**
 * Reset all demo data to default state
 */
export function resetDemoData() {
  try {
    localStorage.removeItem('am_topics');
    localStorage.removeItem('am_questions');
    localStorage.removeItem('am_admin_stats');
    localStorage.removeItem('am_pending_review');
    localStorage.removeItem('am_enrichment_report');
    localStorage.removeItem('am_daily_challenge');
    localStorage.removeItem('am_recent_tests');
  } catch {
    // Ignore if localStorage is unavailable
  }

  // Recreate default data
  initializeDemoData();
}

export default {
  loadTopics,
  loadQuestions,
  simulateQuestionImport,
  simulateTopicUpdate,
  simulateMockTestCreate,
  simulateAnswerSelection,
  simulateResultSubmit,
  initializeDemoData,
  resetDemoData,
};

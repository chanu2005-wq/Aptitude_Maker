/**
 * Demo Mode Configuration for Frontend-Only Authentication
 * 
 * This module enables demo mode for local development and demonstration purposes.
 * In demo mode:
 * - No backend API calls are made
 * - Authentication is handled client-side with hardcoded credentials
 * - Mock data is stored in localStorage/sessionStorage
 * - Production backend integration is preserved but not used
 */

// Hardcoded demo credentials for admin access
export const DEMO_CREDENTIALS = {
  email: 'admin@aptitude.com',
  password: 'admin123',
};

export const DEMO_USER = {
  id: 'demo-admin',
  name: 'Demo Administrator',
  email: 'admin@aptitude.com',
  role: 'admin',
};

/**
 * Check if the application is running in demo mode
 */
export function getIsDemoMode() {
  // Try to read from environment variable first
  const envValue = import.meta.env.VITE_DEMO_MODE || '';
  
  if (envValue === 'true') {
    return true;
  }
  
  // Fall back to localStorage if available
  try {
    const stored = localStorage.getItem('am_demo_mode');
    return stored === 'true';
  } catch {
    return false;
  }
}

/**
 * Set demo mode state in localStorage (for cross-tab persistence)
 */
export function setDemoMode(mode) {
  try {
    localStorage.setItem('am_demo_mode', mode);
  } catch {
    // Ignore if localStorage is unavailable
  }
}

/**
 * Get mock data from localStorage or generate default mock data
 */
export function getMockData() {
  const mockStore = {
    topics: [],
    questions: [],
    adminStats: {},
    pendingReview: [],
    enrichmentReport: null,
    dailyChallenge: null,
    recentTests: [],
  };

  // Try to load from localStorage first
  try {
    const savedData = localStorage.getItem('am_demo_data');
    if (savedData) {
      return JSON.parse(savedData);
    }
  } catch {
    // LocalStorage unavailable, generate default data
  }

  return mockStore;
}

/**
 * Save mock data to localStorage
 */
export function saveMockData(data) {
  try {
    localStorage.setItem('am_demo_data', JSON.stringify(data));
  } catch {
    // Ignore if localStorage is unavailable
  }
}

/**
 * Load demo topics (mock data)
 */
export function getDemoTopics() {
  try {
    const saved = localStorage.getItem('am_topics');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Generate default topics
  }

  const defaultTopics = [
    { _id: 'T001', name: 'Aptitude', category: 'aptitude', questionCount: 35 },
    { _id: 'T002', name: 'Reasoning', category: 'reasoning', questionCount: 28 },
    { _id: 'T003', name: 'Data Interpretation', category: 'aptitude', questionCount: 25 },
    { _id: 'T004', name: 'Logical Reasoning', category: 'reasoning', questionCount: 22 },
    { _id: 'T005', name: 'Number Series', category: 'aptitude', questionCount: 18 },
    { _id: 'T006', name: 'Coding-Decoding', category: 'reasoning', questionCount: 15 },
    { _id: 'T007', name: 'Data Sufficiency', category: 'reasoning', questionCount: 20 },
    { _id: 'T008', name: 'Blood Relations', category: 'aptitude', questionCount: 12 },
  ];

  try {
    localStorage.setItem('am_topics', JSON.stringify(defaultTopics));
  } catch {}

  return defaultTopics;
}

/**
 * Load demo questions (mock data)
 */
export function getDemoQuestions() {
  try {
    const saved = localStorage.getItem('am_questions');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Generate default questions
  }

  const defaultQuestions = [
    { _id: 'Q001', topicId: 'T001', questionText: 'If x + 2 = 5, what is the value of x?', options: ['1', '2', '3', '4'], correctAnswer: '2', explanation: 'Solving the equation gives x = 3' },
    { _id: 'Q002', topicId: 'T001', questionText: 'What is 15% of 200?', options: ['20', '25', '30', '35'], correctAnswer: '30', explanation: '15% of 200 = (15/100) * 200 = 30' },
    { _id: 'Q003', topicId: 'T002', questionText: 'If A faces North, B faces East, and C is to the right of A, what direction is C from B?', options: ['East', 'South', 'West', 'North'], correctAnswer: 'West', explanation: 'A faces North (up), B faces East (right). Right of A is East. West is perpendicular to this.' },
    { _id: 'Q004', topicId: 'T001', questionText: 'A train travels at 60 km/h. What is its speed in m/s?', options: ['16.67', '16.675', '16.68', '16.7'], correctAnswer: '16.67', explanation: '60 km/h = 60 * 1000 / (3600 * 1000) m/s ≈ 16.67 m/s' },
    { _id: 'Q005', topicId: 'T003', questionText: 'Find the next number in the series: 2, 6, 18, 54, ...', options: ['72', '81', '108', '144'], correctAnswer: '108', explanation: 'Each term is multiplied by 3: 2*3=6, 6*3=18, 18*3=54, 54*3=162' },
    { _id: 'Q006', topicId: 'T005', questionText: 'Complete the series: 3, 6, 9, 12, ...', options: ['13', '15', '17', '18'], correctAnswer: '15', explanation: 'The series increments by 3 each time' },
    { _id: 'Q007', topicId: 'T001', questionText: 'If A is B\'s brother and C is A\'s sister, what is C to B?', options: ['Brother', 'Sister', 'Niece', 'Cousin'], correctAnswer: 'Niece', explanation: 'C is A\'s sister (female child), so C is B\'s niece' },
    { _id: 'Q008', topicId: 'T002', questionText: 'A square has a perimeter of 40 cm. What is its area?', options: ['60', '80', '100', '120'], correctAnswer: '100', explanation: 'Side = 40/4 = 10 cm. Area = 10*10 = 100 sq.cm' },
    { _id: 'Q009', topicId: 'T003', questionText: 'The average of five numbers is 60. What is the sum of these numbers?', options: ['240', '250', '300', '360'], correctAnswer: '300', explanation: 'Average * count = 60 * 5 = 300' },
    { _id: 'Q010', topicId: 'T004', questionText: 'In the sequence A, B, C, D, what comes next?', options: ['E', 'F', 'G', 'H'], correctAnswer: 'E', explanation: 'The sequence of alphabet letters continues in order' },
  ];

  try {
    localStorage.setItem('am_questions', JSON.stringify(defaultQuestions));
  } catch {}

  return defaultQuestions;
}

/**
 * Generate mock admin statistics for the demo dashboard
 */
export function generateMockAdminStats() {
  const stats = {
    totalQuestions: 120,
    topicsCount: 8,
    pendingReview: 5,
    enrichmentSubtopic: 45,
    enrichmentCorrectAnswer: 38,
    enrichmentExplanation: 42,
    enrichmentFormulaUsed: 30,
    enrichmentTags: 50,
  };

  try {
    localStorage.setItem('am_admin_stats', JSON.stringify(stats));
  } catch {}

  return stats;
}

/**
 * Generate mock pending review queue
 */
export function generateMockPendingReview() {
  return [
    {
      _id: 'Q_P001',
      sourceFile: 'question_import_2024_01.json',
      sourceQuestionNumber: 5,
      topicId: 'T001',
      questionType: 'Mathematics',
      questionText: 'A man earns $15,000 per year. What is his monthly income?',
      correctAnswer: '$1,250',
      flags: { reviewReason: 'Answer needs verification' },
    },
  ];
}

/**
 * Generate mock AI enrichment report
 */
export function generateMockEnrichmentReport() {
  return {
    subtopic: 45,
    correctAnswer: 38,
    explanation: 42,
    formula_used: 30,
    tags: 50,
  };
}

/**
 * Generate mock daily challenge
 */
export function generateMockDailyChallenge() {
  return {
    _id: 'D_001',
    title: 'Daily Aptitude Challenge',
    date: new Date().toLocaleDateString('en-GB'),
    numberOfQuestions: 15,
    durationMinutes: 30,
    difficulty: 'Medium',
    status: 'active',
    topicCount: 4,
    topics: ['Aptitude', 'Data Interpretation', 'Number Series', 'Reasoning'],
  };
}

/**
 * Generate mock recent test history
 */
export function generateMockRecentTests() {
  return [
    { _id: 'T_001', title: 'General Aptitude Mock 1', total: 25, correctAnswers: 20, incorrectAnswers: 3, unattempted: 2, score: 80, accuracy: 80 },
    { _id: 'T_002', title: 'Reasoning Practice Set', total: 20, correctAnswers: 18, incorrectAnswers: 2, unattempted: 0, score: 90, accuracy: 90 },
    { _id: 'T_003', title: 'Daily Challenge #45', total: 15, correctAnswers: 12, incorrectAnswers: 3, unattempted: 0, score: 80, accuracy: 80 },
  ];
}

/**
 * Initialize default demo data if it doesn't exist
 */
export function initializeDemoData() {
  const topics = getDemoTopics();
  const questions = getDemoQuestions();
  const stats = generateMockAdminStats();
  const pendingReview = generateMockPendingReview();
  const enrichmentReport = generateMockEnrichmentReport();
  const dailyChallenge = generateMockDailyChallenge();
  const recentTests = generateMockRecentTests();

  // Save all data to localStorage for persistence
  saveMockData({ topics, questions, stats, pendingReview, enrichmentReport, dailyChallenge, recentTests });
}

/**
 * Reset demo data to default state
 */
export function resetDemoData() {
  try {
    localStorage.removeItem('am_demo_data');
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

  // Recreate with default data
  initializeDemoData();
}

export default {
  getIsDemoMode,
  setDemoMode,
  getMockData,
  saveMockData,
  getDemoTopics,
  getDemoQuestions,
  generateMockAdminStats,
  generateMockPendingReview,
  generateMockEnrichmentReport,
  generateMockDailyChallenge,
  generateMockRecentTests,
  initializeDemoData,
  resetDemoData,
};

/**
 * Mock Data Service for Demo Mode
 *
 * This service provides mock data responses for all frontend API endpoints
 * when running in demo mode (VITE_DEMO_MODE=true).
 *
 * In production mode, the real API client (axios) is used instead.
 */

import { getIsDemoMode } from '../config/demoMode'
import {
  getDemoTopics,
  getDemoQuestions,
  generateMockAdminStats,
  generateMockPendingReview,
  generateMockEnrichmentReport,
  generateMockDailyChallenge,
  generateMockRecentTests,
} from '../config/demoMode'
import {
  getTopics as qbGetTopics,
  getQuestions as qbGetQuestions,
  getQuestionById as qbGetQuestionById,
  checkAnswer as qbCheckAnswer,
  getMeta as qbGetMeta,
  getAllQuestions as qbGetAllQuestions,
} from '../data/questionBankService'

// Mock responses keyed by endpoint path
const mockResponses = {
  '/api/topics': {
    method: 'GET',
    response: () => ({ data: qbGetTopics(), message: null }),
  },
  '/api/questions': {
    method: 'GET',
    response: ({}, _url, qp) => {
      const topic = qp.topic
      const limit = qp.limit
      const qs = qbGetQuestions(topic, limit ? parseInt(limit, 10) : 100, false);
      return { data: qs, message: null };
    },
  },
  '/api/dashboard': {
    method: 'GET',
    response: () => ({
      data: {
        totalTests: 12,
        averageScore: 78,
        averageAccuracy: 80.5,
        totalQuestionsAttempted: 144,
        topicPerformance: [
          { name: 'Aptitude', accuracy: 85 },
          { name: 'Reasoning', accuracy: 72 },
          { name: 'Data Interpretation', accuracy: 88 },
          { name: 'Number Series', accuracy: 90 },
        ],
        strongestTopic: 'Number Series',
        recommendedTopics: ['Aptitude'],
        weakestTopic: 'Reasoning',
        recentTests: generateMockRecentTests(),
      },
    }),
  },
  '/api/daily-test/today': {
    method: 'GET',
    response: () => ({ data: generateMockDailyChallenge() }),
  },
  '/api/admin/stats': {
    method: 'GET',
    response: () => ({ data: generateMockAdminStats() }),
  },
  '/api/admin/import-report': {
    method: 'GET',
    response: () => ({
      data: [
        { _id: 'Q_PR001', count: qbGetMeta().totalQuestions, approved: qbGetMeta().verifiedAnswers, pending: qbGetMeta().needsReview, rejected: 0 },
      ],
    }),
  },
  '/api/admin/questions/pending': {
    method: 'GET',
    response: () => {
      const pending = qbGetAllQuestions().filter(q => q.needsReview).slice(0, 20)
      return { data: pending }
    },
  },
  '/api/admin/questions/missing-fields-report': {
    method: 'GET',
    response: () => ({ data: {} }),
  },
  '/api/admin/questions/review-queue': {
    method: 'GET',
    response: () => ({ data: generateMockPendingReview() }),
  },
  '/api/bookmarks': {
    method: 'GET',
    response: () => ({ data: [] }),
  },
  '/api/bookmarks/:id': {
    method: 'DELETE',
    response: () => ({ data: { success: true } }),
  },
  '/api/questions/:id/check': {
    method: 'POST',
    response: ({ selectedAnswer }, url) => {
      const match = url.match(/\/questions\/([^\/]+)\/check/)
      const id = match ? match[1] : null
      const result = qbCheckAnswer(id, selectedAnswer)
      return { data: result }
    },
  },
  '/api/questions/:id/verify': {
    method: 'PATCH',
    response: () => ({ data: { success: true } }),
  },
  '/api/questions/:id/review': {
    method: 'POST',
    response: () => ({ data: { success: true } }),
  },
  '/api/admin/questions/:id/verify': {
    method: 'PATCH',
    response: () => ({ data: { success: true } }),
  },
  '/api/admin/questions/:id/review': {
    method: 'POST',
    response: () => ({ data: { success: true } }),
  },
  '/api/admin/questions/enrich': {
    method: 'POST',
    response: () => ({ data: generateMockEnrichmentReport() }),
  },
  '/api/mocktest/:id': {
    method: 'GET',
    response: () => ({
      data: {
        _id: 'mock_tst_001',
        expired: false,
        questions: getDemoQuestions().slice(0, 5),
        remainingSeconds: 3600 - 180,
      },
    }),
  },
  '/api/mocktest/:id/answer': {
    method: 'POST',
    response: () => ({ data: { success: true } }),
  },
  '/api/mocktest/:id/clear': {
    method: 'POST',
    response: () => ({ data: { success: true } }),
  },
  '/api/mocktest/:id/submit': {
    method: 'POST',
    response: () => ({
      data: {
        _id: 'mock_tst_001',
        numberOfQuestions: 10,
        correctAnswers: 7,
        incorrectAnswers: 2,
        unattempted: 1,
        score: 70,
        accuracy: 70,
        timeTakenSeconds: 900,
        topicWisePerformance: [
          { name: 'Aptitude', accuracy: 80 },
          { name: 'Reasoning', accuracy: 60 },
        ],
        review: getDemoQuestions().slice(0, 3),
        answers: [],
      },
    }),
  },
  '/api/mocktest/configure': {
    method: 'POST',
    response: ({ selectedTopics, numberOfQuestions }) => {
      const qs = qbGetQuestions(selectedTopics ? selectedTopics[0] : null, numberOfQuestions || 10, true)
      return {
        testId: 'mock_tst_' + Date.now().toString(36).toUpperCase(),
        questions: qs.length > 0 ? qs : getDemoQuestions().slice(0, 10),
      }
    },
  },
  '/api/daily-test/:id/start': {
    method: 'POST',
    response: () => ({ testId: 'D_001_started' }),
  },
  '/api/results/:testId': {
    method: 'GET',
    response: () => ({
      data: {
        _id: 'mock_tst_001',
        numberOfQuestions: 25,
        correctAnswers: 20,
        incorrectAnswers: 3,
        unattempted: 2,
        score: 80,
        accuracy: 80,
        timeTakenSeconds: 1920,
        topicWisePerformance: [
          { name: 'Aptitude', accuracy: 85 },
          { name: 'Reasoning', accuracy: 70 },
          { name: 'Data Interpretation', accuracy: 90 },
        ],
        review: getDemoQuestions().slice(0, 3),
        answers: [],
      },
    }),
  },
  '/api/ai/enrich-questions': {
    method: 'POST',
    response: () => ({ data: generateMockEnrichmentReport() }),
  },
}

/**
 * Match an incoming request URL against mock endpoints.
 * Supports route parameters like /api/mocktest/:id
 */
function matchMockEndpoint(url, method) {
  // Remove query string and base path
  const path = url.split('?')[0]

  for (const [endpoint, config] of Object.entries(mockResponses)) {
    if (config.method !== method) continue

    // Exact match
    if (endpoint === path) return config

    // Parameterized match (e.g., /api/mocktest/:id matches /api/mocktest/abc123)
    const endpointParts = endpoint.split('/')
    const pathParts = path.split('/')

    if (endpointParts.length === pathParts.length) {
      let matched = true
      for (let i = 0; i < endpointParts.length; i++) {
        const ep = endpointParts[i]
        const pp = pathParts[i]
        if (ep.startsWith(':')) continue // route param like :id, :testId
        if (ep !== pp) { matched = false; break }
      }
      if (matched) return config
    }
  }

  return null
}

/**
 * Get mock response for a given request URL and method.
 * Returns null if no mock is defined.
 */
export function getMockResponse(url, method = 'GET') {
  if (!getIsDemoMode()) return null

  const match = matchMockEndpoint(url, method)
  if (!match) return null

  // Extract query params for endpoints that need them
  const queryParams = {}
  const queryString = url.split('?')[1]
  if (queryString) {
    for (const param of queryString.split('&')) {
      const [key, value] = param.split('=')
      if (key) queryParams[key] = value
    }
  }

  return match.response(queryParams, url)
}

/**
 * Simulate a fetch-style request for demo mode.
 * Returns a Response-like object.
 */
export async function mockFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const queryParams = options.queryParams || {}

  const match = matchMockEndpoint(url, method)

  if (match) {
    // For POST requests, options.body may contain the payload
    let body = {}
    if (options.body) {
      try {
        body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body
      } catch {
        body = {}
      }
    }

    const result = match.response(body, url, queryParams)
    return {
      status: 200,
      ok: true,
      data: result,
      headers: {},
      text: async () => JSON.stringify(result),
      json: async () => result,
    }
  }

  // No mock defined for this endpoint - return empty success
  return {
    status: 200,
    ok: true,
    data: null,
    headers: {},
    text: async () => 'null',
    json: async () => null,
  }
}

export default {
  getMockResponse,
  mockFetch,
  mockResponses,
}

import axios from 'axios'

import { getIsDemoMode } from '../config/demoMode'
import { mockFetch } from './mocks'

/**
 * Custom axios adapter for demo mode.
 * Completely replaces the HTTP dispatch layer so no backend requests are made.
 * All API calls are resolved with mock data directly.
 */
const mockAdapter = async (config) => {
  const base = config.baseURL || ''
  const url = config.url || ''
  const fullUrl = base + url
  const method = (config.method || 'GET').toUpperCase()

  // Build query params from config.params (axios puts them there, not in URL)
  const queryParams = {}
  if (config.params) {
    for (const [key, value] of Object.entries(config.params)) {
      queryParams[key] = String(value)
    }
  }

  // Skip auth endpoints - AuthContext handles them locally
  if (fullUrl.includes('/auth/')) {
    return config
  }

  const mockResponse = await mockFetch(fullUrl, { method, queryParams })

  return {
    data: mockResponse.data,
    status: mockResponse.status,
    statusText: 'OK',
    headers: mockResponse.headers || {},
    config,
    request: {},
  }
}

const api = axios.create({
  baseURL: '/api',
  adapter: getIsDemoMode() ? mockAdapter : undefined,
})

/**
 * Production mode: add auth token and handle 401 redirects.
 * Only applies when NOT in demo mode (adapter is undefined).
 */
if (!getIsDemoMode()) {
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('am_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  api.interceptors.response.use(
    (res) => res,
    (err) => {
      if (err.response?.status === 401) {
        localStorage.removeItem('am_token')
        localStorage.removeItem('am_user')
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login'
        }
      }
      return Promise.reject(err)
    },
  )
}

export default api

import { createContext, useContext, useEffect, useMemo, useState } from 'react'

import api from '../api/client'
import { getIsDemoMode, DEMO_USER } from '../config/demoMode'
import { storeUserSession, updateLastActivityTimestamp } from '../api/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('am_user') || 'null')
      if (stored) {
        return stored
      }
    } catch {
      // Ignore any errors loading from localStorage
    }
    return null
  })

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getIsDemoMode()) {
      // Production mode: fetch actual user from backend
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.data.data)
          try {
            localStorage.setItem('am_user', JSON.stringify(res.data.data))
          } catch {}
        })
        .catch(() => {
          setUser(null)
          try {
            localStorage.removeItem('am_token')
            localStorage.removeItem('am_user')
          } catch {}
        })
        .finally(() => setLoading(false))
      return
    }

    // Demo mode: restore session from localStorage without any backend call
    const storedUser = JSON.parse(localStorage.getItem('am_user') || 'null')
    const demoSession = localStorage.getItem('am_demo_session')
    const currentPath = window.location.pathname

    if (storedUser && storedUser.email === DEMO_USER.email) {
      // Existing demo session found - restore it
      setUser(DEMO_USER)
      updateLastActivityTimestamp()
      // Redirect to dashboard if we're on login page
      if (currentPath === '/login') {
        window.location.href = '/dashboard'
      }
    } else if (demoSession) {
      // Session timestamp exists but user object may be missing - still valid
      try {
        const lastActivity = new Date(demoSession)
        const now = new Date()
        if ((now - lastActivity) < 604800000) {
          // Within one week - restore session
          setUser(DEMO_USER)
          updateLastActivityTimestamp()
          if (currentPath === '/login') {
            window.location.href = '/dashboard'
          }
        } else {
          try {
            localStorage.removeItem('am_demo_session')
          } catch {}
        }
      } catch {}
    }

    setLoading(false)
  }, [])

  const login = async (email, password) => {
    if (getIsDemoMode()) {
      // Demo mode: validate credentials locally, NO backend call
      if (email === 'admin@aptitude.com' && password === 'admin123') {
        const demoUser = { ...DEMO_USER }

        // Store session data for persistence across refreshes
        storeUserSession(demoUser)

        setUser(demoUser)
        return demoUser
      } else {
        throw new Error('Invalid email or password')
      }
    }

    // Production mode: call backend API
    const res = await api.post('/auth/login', { email, password })

    localStorage.setItem('am_token', res.data.token)
    localStorage.setItem('am_user', JSON.stringify(res.data.user))
    setUser(res.data.user)

    return res.data.user
  }

  const register = async (name, email, password) => {
    if (getIsDemoMode()) {
      throw new Error(
        'Registration is not available in demo mode. Use login with admin@aptitude.com / admin123'
      )
    }

    const res = await api.post('/auth/register', { name, email, password })

    localStorage.setItem('am_token', res.data.token)
    localStorage.setItem('am_user', JSON.stringify(res.data.user))
    setUser(res.data.user)

    return res.data.user
  }

  const logout = async () => {
    try {
      if (!getIsDemoMode()) {
        await api.post('/auth/logout')
      }
    } catch {
      /* ignore */
    }

    localStorage.removeItem('am_token')
    localStorage.removeItem('am_user')
    localStorage.removeItem('am_demo_session')
    try {
      localStorage.removeItem('am_demo_last_activity')
    } catch {}

    try {
      sessionStorage.removeItem('auth_token')
    } catch {}

    setTimeout(() => {
      window.location.href = '/'
    }, 100)

    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      isAdmin: user?.role === 'admin' || user?.email === 'admin@aptitude.com',
      isDemoMode: getIsDemoMode(),
    }),
    [user, loading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export default {
  DEMO_USER,
}

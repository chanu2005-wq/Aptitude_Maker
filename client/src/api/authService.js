/**
 * Frontend-Only Authentication Service
 * 
 * This service handles authentication entirely within the browser without
 * any backend API calls. It uses localStorage for session management and
 * validates credentials client-side.
 * 
 * For production use, this would be replaced by actual API calls to:
 * - /api/auth/login
 * - /api/auth/me
 * - /api/auth/logout
 * 
 * In demo mode (VITE_DEMO_MODE=true), it uses the hardcoded demo credentials.
 */

import isDemoMode from '../config/demoMode';

// Demo credentials for admin login
const DEMO_CREDENTIALS = {
  email: 'admin@aptitude.com',
  password: 'admin123',
};

const DEMO_USER = {
  id: 'demo-admin',
  name: 'Demo Administrator',
  email: 'admin@aptitude.com',
  role: 'admin',
};

/**
 * Validate if the provided credentials match demo credentials
 * This is a client-side only check for demo mode authentication
 */
export function validateDemoCredentials(email, password) {
  return (
    email.toLowerCase().trim() === DEMO_CREDENTIALS.email &&
    password === DEMO_CREDENTIALS.password
  );
}

/**
 * Simulate login using the demo credentials
 * In production, this would make an API call to /api/auth/login
 */
export function simulateLogin(email, password) {
  // Validate credentials against demo credentials
  if (!validateDemoCredentials(email, password)) {
    throw new Error('Invalid email or password');
  }

  // Return the demo user object as if it came from the backend
  return DEMO_USER;
}

/**
 * Simulate register for demo mode (creates a mock user in localStorage)
 * In production, this would make an API call to /api/auth/register
 */
export function simulateRegister(name, email, password) {
  if (!validateDemoCredentials(email, password)) {
    throw new Error('Invalid email or password. Please use admin@aptitude.com and admin123');
  }

  // For demo mode, we cannot register new users - only the admin credentials work
  throw new Error(
    'Registration is not available in demo mode. Use login with admin@aptitude.com / admin123'
  );
}

/**
 * Simulate logout without any API call
 * In production, this would make an API call to /api/auth/logout
 */
export function simulateLogout() {
  // Clear all auth-related localStorage items
  try {
    localStorage.removeItem('am_token');
    localStorage.removeItem('am_user');
    localStorage.removeItem('am_demo_session');
    localStorage.removeItem('am_demo_last_activity');
  } catch (err) {
    // Ignore if localStorage is unavailable
  }

  // Clear session storage items related to auth
  try {
    sessionStorage.removeItem('auth_token');
  } catch (err) {
    // Ignore if sessionStorage is unavailable
  }

  // Redirect to root
  window.location.href = '/';
}

/**
 * Check if the stored credentials are the demo credentials
 */
export function isDemoUser() {
  const userStr = localStorage.getItem('am_user');
  
  if (!userStr) {
    return false;
  }

  try {
    const user = JSON.parse(userStr);
    return user.role === 'admin' || user.email === DEMO_CREDENTIALS.email;
  } catch {
    return false;
  }
}

/**
 * Get the demo user data from localStorage or return the default demo user
 */
export function getStoredUser() {
  const userStr = localStorage.getItem('am_user');

  if (!userStr) {
    return null;
  }

  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

/**
 * Store the current user session in localStorage
 */
export function storeUserSession(user) {
  // Try to save to localStorage first
  try {
    localStorage.setItem('am_user', JSON.stringify(user));
  } catch (err) {
    console.warn('Failed to store user session in localStorage:', err);
  }

  // Also store in sessionStorage for persistence across sessions if needed
  try {
    sessionStorage.setItem('am_user_session', JSON.stringify(user));
  } catch (err) {
    // Ignore
  }

  // If this is the demo admin, also store the session timestamp
  if (user.role === 'admin' || user.email === DEMO_CREDENTIALS.email) {
    try {
      const now = new Date().toISOString();
      localStorage.setItem('am_demo_session', now);
      localStorage.setItem('am_demo_last_activity', now);
    } catch (err) {
      // Ignore
    }
  }
}

/**
 * Get the last activity timestamp for demo session
 */
export function getLastActivityTimestamp() {
  try {
    return localStorage.getItem('am_demo_last_activity');
  } catch {
    return null;
  }
}

/**
 * Update the last activity timestamp
 */
export function updateLastActivityTimestamp() {
  const now = new Date().toISOString();
  try {
    localStorage.setItem('am_demo_last_activity', now);
  } catch {
    // Ignore
  }
}

/**
 * Simulate API call to /api/auth/login
 * For demo mode, validates credentials client-side and returns demo user
 * For production mode (when VITE_DEMO_MODE is false), would call actual backend API
 */
export async function authLogin(email, password) {
  if (isDemoMode()) {
    // Demo mode: validate locally and return mock response
    const user = simulateLogin(email, password);
    
    // Store the session
    storeUserSession(user);
    
    // Update activity timestamp
    updateLastActivityTimestamp();

    return {
      data: {
        user,
        token: 'mock-admin-token-' + Date.now(), // A mock JWT token for demo purposes
      },
    };
  } else {
    // Production mode (not in demo): would call actual API
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error('Authentication failed');
    }

    const data = await response.json();
    storeUserSession(data.user);
    updateLastActivityTimestamp();

    return {
      data: {
        user: data.user,
        token: data.token,
      },
    };
  }
}

/**
 * Simulate API call to /api/auth/me
 * Returns the stored user information
 */
export async function authMe() {
  const user = getStoredUser();

  if (!user) {
    throw new Error('No authentication token found');
  }

  return {
    data: user,
  };
}

/**
 * Simulate API call to /api/auth/logout
 * Clears all auth-related storage and redirects
 */
export async function authLogout() {
  simulateLogout();
  return {
    data: null,
  };
}

/**
 * Register a new user (demo mode only)
 * Currently not allowed - only the admin credentials work
 */
export async function authRegister(name, email, password) {
  if (isDemoMode()) {
    // In demo mode, registration is not available
    throw new Error('Registration is not available in demo mode. Use login with admin@aptitude.com / admin123');
  } else {
    // Production: would call actual API
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    if (!response.ok) {
      throw new Error('Registration failed');
    }

    return response.json();
  }
}

/**
 * Check if credentials are valid for login (including demo credentials)
 */
export function canLogin(email, password) {
  if (!email || !password) {
    return false;
  }

  if (isDemoMode()) {
    // In demo mode, only the hardcoded credentials work
    return validateDemoCredentials(email, password);
  }

  // In production mode, would check against database
  // For now, just check format
  const emailValid = /\S+\@\S+\.\S+/.test(email);
  const passwordMinLength = password.length >= 6;

  return emailValid && passwordMinLength;
}

/**
 * Get error message based on login failure scenario
 */
export function getLoginErrorMessage() {
  // This is a placeholder - would be more specific in production
  if (isDemoMode()) {
    return 'Invalid credentials. Try admin@aptitude.com / admin123';
  }
  return 'Unable to login. Please try again.';
}

/**
 * Check if user is admin based on stored role
 */
export function isAdmin() {
  const user = getStoredUser();
  return user?.role === 'admin' || user?.email === DEMO_CREDENTIALS.email;
}

/**
 * Clear authentication state and redirect to root
 */
export function clearAuthAndRedirect(to) {
  if (to !== undefined && to !== null) {
    window.location.href = to;
  }
  simulateLogout();
}

// Export default for backward compatibility with existing code
export default {
  authLogin,
  authMe,
  authLogout,
  authRegister,
  canLogin,
  getLoginErrorMessage,
  isAdmin,
  clearAuthAndRedirect,
  isDemoMode,
  validateDemoCredentials,
  simulateLogin,
  simulateLogout,
};

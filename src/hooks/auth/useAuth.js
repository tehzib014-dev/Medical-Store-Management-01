// useAuth Hook
// Main authentication hook for React components

import { useEffect, useState, useContext, useCallback, createContext } from 'react';
import sessionManager from '../../services/session/sessionManager';
import authService from '../../services/auth/authService';
import { shouldRefreshToken, getTokenExpiresIn } from '../../services/auth/tokenUtils';

export const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

/**
 * Custom hook for authentication
 * @returns {Object} - Auth state and methods
 */
export const useAuthHook = () => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSessionValid, setIsSessionValid] = useState(false);

  /**
   * Logout user
   * @param {string} reason - Logout reason
   * @returns {Promise<void>}
   */
  const handleLogout = useCallback(async (reason = 'User logout') => {
    setLoading(true);
    console.log('Logging out:', reason);

    try {
      await authService.logout();
    } catch (err) {
      console.error('Error during logout:', err);
    } finally {
      setSession(null);
      setUser(null);
      setIsSessionValid(false);
      setError(null);
      setLoading(false);
    }
  }, []);

  /**
   * Refresh session/token
   * @returns {Promise<void>}
   */
  const refreshSession = useCallback(async () => {
    try {
      const currentSession = sessionManager.getCurrentSession();
      if (!currentSession) return;

      await sessionManager.refreshAccessToken(currentSession.sessionId);
      
      // Update last activity
      await sessionManager.updateSessionActivity(currentSession.sessionId);
    } catch (err) {
      console.error('Error refreshing session:', err);
      handleLogout('Token refresh failed');
    }
  }, [handleLogout]);

  /**
   * Login user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} role - User role
   * @returns {Promise<Object>} - Session data
   */
  const handleLogin = useCallback(async (email, password, role) => {
    setLoading(true);
    setError(null);

    try {
      const result = await authService.login(email, password, role);

      if (result.success) {
        setSession(result.session);
        setUser(result.user);
        setIsSessionValid(true);
        return result;
      }
    } catch (err) {
      const errorMsg = err.message || 'Login failed';
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Check if session is valid on mount and periodically
  useEffect(() => {
    const checkSession = () => {
      const currentSession = sessionManager.getCurrentSession();
      const token = sessionManager.getAccessToken();

      if (currentSession && token && sessionManager.isSessionValid()) {
        setSession(currentSession);
        setUser({
          uid: currentSession.uid,
          email: currentSession.email,
          role: currentSession.role,
          permissions: currentSession.permissions
        });
        setIsSessionValid(true);

        // Update last activity
        sessionManager.updateSessionActivity(currentSession.sessionId);

        // Check if token needs refresh
        if (shouldRefreshToken(token)) {
          refreshSession();
        }
      } else {
        setSession(null);
        setUser(null);
        setIsSessionValid(false);
        sessionManager.clearSession();
      }
      setLoading(false);
    };

    checkSession();

    // Set up interval to check session validity and idle timeout
    const sessionCheckInterval = setInterval(() => {
      if (!sessionManager.isSessionValid()) {
        setIsSessionValid(false);
        sessionManager.clearSession();
      }

      // Check for idle timeout
      if (sessionManager.isSessionIdle()) {
        handleLogout('Session idle timeout');
      }

      // Auto-refresh token if needed
      const token = sessionManager.getAccessToken();
      if (token && shouldRefreshToken(token)) {
        refreshSession();
      }
    }, 60000); // Check every minute

    return () => clearInterval(sessionCheckInterval);
  }, [handleLogout, refreshSession]);

  /**
   * Check if user has permission
   * @param {string} permission - Permission to check
   * @returns {boolean} - Whether user has permission
   */
  const hasPermission = useCallback((permission) => {
    if (!user) return false;
    return user.permissions?.includes(permission) || false;
  }, [user]);

  /**
   * Check if user has role
   * @param {string|Array} role - Role(s) to check
   * @returns {boolean} - Whether user has role
   */
  const hasRole = useCallback((role) => {
    if (!user) return false;
    if (Array.isArray(role)) {
      return role.includes(user.role);
    }
    return user.role === role;
  }, [user]);

  /**
   * Get time until token expiration
   * @returns {number|null} - Seconds until expiration
   */
  const getTokenExpiry = useCallback(() => {
    const token = sessionManager.getAccessToken();
    if (!token) return null;
    return getTokenExpiresIn(token);
  }, []);

  return {
    // State
    user,
    session,
    loading,
    error,
    isAuthenticated: !!user && isSessionValid,
    isSessionValid,

    // Methods
    login: handleLogin,
    logout: handleLogout,
    refreshSession,
    hasPermission,
    hasRole,
    getTokenExpiry,
    clearError: () => setError(null)
  };
};

export default useAuthHook;

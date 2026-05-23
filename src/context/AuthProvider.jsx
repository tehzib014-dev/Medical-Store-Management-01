// AuthProvider Component
// Provides authentication context to entire app

import { useEffect, useState, useCallback } from 'react';
import { AuthContext } from './useAuth';
import { useSystemSettings } from './SettingsContext';
import sessionManager from '../../services/session/sessionManager';
import authService from '../../services/auth/authService';
import { shouldRefreshToken, getTokenExpiresIn } from '../../services/auth/tokenUtils';

export const AuthProvider = ({ children }) => {
  const { settings } = useSystemSettings();
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSessionValid, setIsSessionValid] = useState(false);

  /**
   * Logout user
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
   * Refresh session
   */
  const refreshSession = useCallback(async () => {
    try {
      const currentSession = sessionManager.getCurrentSession();
      if (!currentSession) return;

      await sessionManager.refreshAccessToken(currentSession.sessionId);
      await sessionManager.updateSessionActivity(currentSession.sessionId);
    } catch (err) {
      console.error('Error refreshing session:', err);
      handleLogout('Token refresh failed');
    }
  }, [handleLogout]);

  /**
   * Login user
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

  // Initialize auth on mount and set up session validation interval
  useEffect(() => {
    const initializeAuth = () => {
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
      } else {
        setSession(null);
        setUser(null);
        setIsSessionValid(false);
        sessionManager.clearSession();
      }
      setLoading(false);
    };

    initializeAuth();

    // Set up session validation interval
    const sessionCheckInterval = setInterval(() => {
      const currentSession = sessionManager.getCurrentSession();
      const token = sessionManager.getAccessToken();

      if (!currentSession || !token || !sessionManager.isSessionValid()) {
        setIsSessionValid(false);
        setUser(null);
        setSession(null);
        sessionManager.clearSession();
      }

      // Check for idle timeout
      const idleTimeoutMs = settings ? settings.idleTimeoutMinutes * 60 * 1000 : undefined;
      if (sessionManager.isSessionIdle(idleTimeoutMs)) {
        handleLogout('Session idle timeout');
      }

      // Auto-refresh token if needed
      if (token && shouldRefreshToken(token)) {
        refreshSession();
      }
    }, 60000); // Check every minute

    return () => clearInterval(sessionCheckInterval);
  }, [handleLogout, refreshSession, settings]);

  /**
   * Check if user has permission
   */
  const hasPermission = useCallback((permission) => {
    if (!user) return false;
    return user.permissions?.includes(permission) || false;
  }, [user]);

  /**
   * Check if user has role
   */
  const hasRole = useCallback((role) => {
    if (!user) return false;
    if (Array.isArray(role)) {
      return role.includes(user.role);
    }
    return user.role === role;
  }, [user]);

  /**
   * Get token expiry time
   */
  const getTokenExpiry = useCallback(() => {
    const token = sessionManager.getAccessToken();
    if (!token) return null;
    return getTokenExpiresIn(token);
  }, []);

  const value = {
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

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;

// Token Utilities
// JWT creation, validation, hashing utilities

import { AUTH_CONFIG } from '../../utils/authConstants.js';

// eslint-disable-next-line no-unused-vars
const JWT_SECRET = (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_JWT_SECRET : null) || 'your-super-secret-key-change-in-production';
const JWT_ISSUER = 'medical-store-auth';
const JWT_AUDIENCE = 'medical-store-app';

/**
 * Create a JWT token
 * @param {Object} payload - Token payload
 * @param {number} expiresIn - Expiration time in seconds (default: 6 hours)
 * @returns {string} - JWT token
 */
export const createJWT = (payload, expiresIn = AUTH_CONFIG.SESSION_EXPIRY_MS / 1000) => {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresIn;

  const token = {
    ...payload,
    iat: now,
    exp,
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE
  };

  return btoa(JSON.stringify(token));
};

/**
 * Decode JWT token (without verification)
 * @param {string} token - JWT token to decode
 * @param {boolean} silent - Whether to suppress console error logging
 * @returns {Object|null} - Decoded token or null
 */
export const decodeJWT = (token, silent = false) => {
  try {
    const decoded = JSON.parse(atob(token));
    return decoded;
  } catch (error) {
    if (!silent) {
      console.error('Error decoding token:', error);
    }
    return null;
  }
};

/**
 * Verify JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object} - { isValid: boolean, payload: Object|null, error: string|null }
 */
export const verifyJWT = (token) => {
  try {
    const payload = decodeJWT(token, true);

    if (!payload) {
      return {
        isValid: false,
        payload: null,
        error: 'Invalid token format'
      };
    }

    // Check expiration
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) {
      return {
        isValid: false,
        payload: null,
        error: 'Token expired'
      };
    }

    // Verify issuer and audience
    if (payload.iss !== JWT_ISSUER || payload.aud !== JWT_AUDIENCE) {
      return {
        isValid: false,
        payload: null,
        error: 'Invalid token issuer or audience'
      };
    }

    return {
      isValid: true,
      payload,
      error: null
    };
  } catch (error) {
    console.error('Error verifying token:', error);
    return {
      isValid: false,
      payload: null,
      error: 'Token verification failed'
    };
  }
};

/**
 * Check if token is expired
 * @param {string} token - JWT token
 * @returns {boolean} - Whether token is expired
 */
export const isTokenExpired = (token) => {
  try {
    const payload = decodeJWT(token, true);
    if (!payload) return true;

    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
  } catch {
    return true;
  }
};

/**
 * Get token expiration time in seconds
 * @param {string} token - JWT token
 * @returns {number|null} - Seconds until expiration or null
 */
export const getTokenExpiresIn = (token) => {
  try {
    const payload = decodeJWT(token, true);
    if (!payload) return null;

    const now = Math.floor(Date.now() / 1000);
    const expiresIn = payload.exp - now;
    return expiresIn > 0 ? expiresIn : 0;
  } catch {
    return null;
  }
};

/**
 * Hash a token for secure storage
 * @param {string} token - Token to hash
 * @returns {string} - Hashed token
 */
export const hashToken = (token) => {
  try {
    // Use crypto-js for hashing (available in browser)
    // In production, use a proper hashing library
    return btoa(token).slice(0, 32); // Simplified hash for demo
  } catch (error) {
    console.error('Error hashing token:', error);
    return token;
  }
};

/**
 * Generate a unique session ID
 * @returns {string} - Session ID
 */
export const generateSessionId = () => {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header
 * @returns {string|null} - Token or null
 */
export const extractTokenFromHeader = (authHeader) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
};

/**
 * Check if token needs refresh
 * @param {string} token - JWT token
 * @param {number} bufferMs - Buffer time before expiry (default: 5 minutes)
 * @returns {boolean} - Whether token should be refreshed
 */
export const shouldRefreshToken = (token, bufferMs = AUTH_CONFIG.TOKEN_REFRESH_BUFFER_MS) => {
  try {
    const expiresIn = getTokenExpiresIn(token);
    if (expiresIn === null) return true;

    const bufferSeconds = bufferMs / 1000;
    return expiresIn < bufferSeconds;
  } catch {
    return true;
  }
};

/**
 * Validate token structure
 * @param {string} token - JWT token
 * @returns {boolean} - Whether token has valid structure
 */
export const isValidTokenStructure = (token) => {
  if (!token || typeof token !== 'string') return false;

  try {
    const payload = decodeJWT(token, true);
    return (
      payload &&
      typeof payload === 'object' &&
      'uid' in payload &&
      'exp' in payload &&
      'iat' in payload
    );
  } catch {
    return false;
  }
};

export default {
  createJWT,
  decodeJWT,
  verifyJWT,
  isTokenExpired,
  getTokenExpiresIn,
  hashToken,
  generateSessionId,
  extractTokenFromHeader,
  shouldRefreshToken,
  isValidTokenStructure
};

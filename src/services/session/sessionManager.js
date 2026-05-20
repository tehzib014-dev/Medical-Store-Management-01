// Session Manager Service
// Handles session creation, validation, refresh, and cleanup

import { db } from '../../firebase/firebase';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';
import { AUTH_CONFIG } from '../../utils/authConstants';
import { generateSessionId, hashToken, createJWT } from '../auth/tokenUtils';

class SessionManager {
  constructor() {
    this.sessionStorageKey = 'medicalstore_session';
    this.tokenStorageKey = 'medicalstore_token';
    this.refreshTokenKey = 'medicalstore_refresh_token';
  }

  /**
   * Create a new session after successful login
   * @param {Object} user - User object from auth
   * @param {string} role - User's role
   * @param {Array} permissions - User's permissions
   * @param {string} ipAddress - Client IP address
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<Object>} - Session object with token
   */
  async createSession(user, role, permissions, ipAddress, userAgent) {
    try {
      const sessionId = generateSessionId();
      const accessToken = createJWT({
        uid: user.uid,
        email: user.email,
        role,
        permissions,
        sessionId
      });

      const refreshToken = createJWT({
        uid: user.uid,
        type: 'refresh',
        sessionId
      }, 7 * 24 * 60 * 60); // 7 days

      const now = new Date();
      const expiryTime = new Date(now.getTime() + AUTH_CONFIG.SESSION_EXPIRY_MS);

      // Session document for Firestore
      const sessionData = {
        sessionId,
        uid: user.uid,
        email: user.email,
        role,
        accessToken: hashToken(accessToken),
        refreshToken: hashToken(refreshToken),
        tokenExpiry: expiryTime,
        createdAt: now,
        lastActivity: now,
        ipAddress,
        userAgent,
        isActive: true,
        metadata: {
          deviceName: this.getDeviceName(userAgent),
          location: null
        }
      };

      // Save session to Firestore
      await setDoc(doc(db, 'sessions', sessionId), sessionData);

      // Store in session storage
      const sessionObj = {
        sessionId,
        uid: user.uid,
        email: user.email,
        role,
        permissions,
        expiryTime: expiryTime.toISOString(),
        createdAt: now.toISOString()
      };

      sessionStorage.setItem(this.sessionStorageKey, JSON.stringify(sessionObj));
      sessionStorage.setItem(this.tokenStorageKey, accessToken);
      sessionStorage.setItem(this.refreshTokenKey, refreshToken);

      return {
        sessionId,
        accessToken,
        refreshToken,
        expiresIn: AUTH_CONFIG.SESSION_EXPIRY_MS / 1000,
        user: {
          uid: user.uid,
          email: user.email,
          name: user.displayName,
          role,
          permissions
        }
      };
    } catch (error) {
      console.error('Error creating session:', error);
      throw new Error('Failed to create session');
    }
  }

  /**
   * Get current session from storage
   * @returns {Object|null} - Session object or null
   */
  getCurrentSession() {
    try {
      const session = sessionStorage.getItem(this.sessionStorageKey);
      return session ? JSON.parse(session) : null;
    } catch (error) {
      console.error('Error reading session:', error);
      return null;
    }
  }

  /**
   * Get access token from storage
   * @returns {string|null} - Access token or null
   */
  getAccessToken() {
    return sessionStorage.getItem(this.tokenStorageKey);
  }

  /**
   * Get refresh token from storage
   * @returns {string|null} - Refresh token or null
   */
  getRefreshToken() {
    return sessionStorage.getItem(this.refreshTokenKey);
  }

  /**
   * Update session last activity timestamp
   * @param {string} sessionId - Session ID
   * @returns {Promise<void>}
   */
  async updateSessionActivity(sessionId) {
    try {
      const sessionRef = doc(db, 'sessions', sessionId);
      await updateDoc(sessionRef, {
        lastActivity: serverTimestamp()
      });

      // Update local session
      const session = this.getCurrentSession();
      if (session && session.sessionId === sessionId) {
        session.lastActivity = new Date().toISOString();
        sessionStorage.setItem(this.sessionStorageKey, JSON.stringify(session));
      }
    } catch (error) {
      console.error('Error updating session activity:', error);
    }
  }

  /**
   * Check if session is still valid
   * @returns {boolean} - Whether session is valid
   */
  isSessionValid() {
    try {
      const session = this.getCurrentSession();
      if (!session) return false;

      const expiryTime = new Date(session.expiryTime);
      const now = new Date();

      // Check if session has expired
      if (now > expiryTime) {
        this.clearSession();
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error validating session:', error);
      return false;
    }
  }

  /**
   * Check if session is idle
   * @param {number} idleTimeout - Idle timeout in ms
   * @returns {boolean} - Whether session is idle
   */
  isSessionIdle(idleTimeout = AUTH_CONFIG.IDLE_TIMEOUT_MS) {
    try {
      const session = this.getCurrentSession();
      if (!session || !session.lastActivity) return false;

      const lastActivity = new Date(session.lastActivity);
      const now = new Date();
      const timeSinceLastActivity = now.getTime() - lastActivity.getTime();

      return timeSinceLastActivity > idleTimeout;
    } catch (error) {
      console.error('Error checking idle time:', error);
      return false;
    }
  }

  /**
   * Refresh access token before expiration
   * @param {string} sessionId - Session ID
   * @returns {Promise<string>} - New access token
   */
  async refreshAccessToken(sessionId) {
    try {
      const session = this.getCurrentSession();
      if (!session) throw new Error('No active session');

      // Create new access token with same data
      const newAccessToken = createJWT({
        uid: session.uid,
        email: session.email,
        role: session.role,
        permissions: session.permissions,
        sessionId
      });

      // Update in storage
      sessionStorage.setItem(this.tokenStorageKey, newAccessToken);

      // Update in Firestore
      const sessionRef = doc(db, 'sessions', sessionId);
      await updateDoc(sessionRef, {
        accessToken: hashToken(newAccessToken),
        lastActivity: serverTimestamp()
      });

      return newAccessToken;
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw new Error('Failed to refresh token');
    }
  }

  /**
   * Validate session in Firestore
   * @param {string} sessionId - Session ID to validate
   * @returns {Promise<Object|null>} - Session data or null if invalid
   */
  async validateSessionInFirestore(sessionId) {
    try {
      const sessionRef = doc(db, 'sessions', sessionId);
      const sessionSnap = await getDoc(sessionRef);

      if (!sessionSnap.exists()) {
        return null;
      }

      const sessionData = sessionSnap.data();

      // Check if session is active
      if (!sessionData.isActive) {
        return null;
      }

      // Check if token is in blacklist
      const isBlacklisted = await this.isTokenBlacklisted(sessionId);
      if (isBlacklisted) {
        await this.deactivateSession(sessionId);
        return null;
      }

      return sessionData;
    } catch (error) {
      console.error('Error validating session in Firestore:', error);
      return null;
    }
  }

  /**
   * Check if token is blacklisted
   * @param {string} sessionId - Session ID
   * @returns {Promise<boolean>} - Whether token is blacklisted
   */
  async isTokenBlacklisted(sessionId) {
    try {
      const q = query(
        collection(db, 'blacklistedTokens'),
        where('sessionId', '==', sessionId)
      );
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty;
    } catch (error) {
      console.error('Error checking blacklist:', error);
      return false;
    }
  }

  /**
   * Deactivate session (called on logout or token revocation)
   * @param {string} sessionId - Session ID to deactivate
   * @param {string} reason - Reason for deactivation
   * @returns {Promise<void>}
   */
  async deactivateSession(sessionId, reason = 'logout') {
    try {
      const sessionRef = doc(db, 'sessions', sessionId);
      
      // Mark session as inactive
      await updateDoc(sessionRef, {
        isActive: false
      });

      // Add token to blacklist
      const session = this.getCurrentSession();
      if (session && session.sessionId === sessionId) {
        const accessToken = this.getAccessToken();
        if (accessToken) {
          const tokenHash = hashToken(accessToken);
          const expiryTime = new Date(session.expiryTime);

          await setDoc(
            doc(db, 'blacklistedTokens', tokenHash),
            {
              tokenId: tokenHash,
              uid: session.uid,
              sessionId,
              reason,
              revokedAt: new Date(),
              expiresAt: expiryTime,
              metadata: {
                revokedBy: 'user'
              }
            }
          );
        }
      }
    } catch (error) {
      console.error('Error deactivating session:', error);
    }
  }

  /**
   * Revoke all sessions for a user (admin action)
   * @param {string} uid - User ID
   * @param {string} revokedBy - Admin UID
   * @returns {Promise<number>} - Number of sessions revoked
   */
  async revokeAllUserSessions(uid, revokedBy) {
    try {
      const q = query(
        collection(db, 'sessions'),
        where('uid', '==', uid),
        where('isActive', '==', true)
      );
      const querySnapshot = await getDocs(q);
      let count = 0;

      for (const sessionDoc of querySnapshot.docs) {
        const sessionData = sessionDoc.data();
        
        // Mark as inactive
        await updateDoc(doc(db, 'sessions', sessionData.sessionId), {
          isActive: false
        });

        // Add to blacklist
        const tokenHash = hashToken(sessionData.accessToken);
        await setDoc(
          doc(db, 'blacklistedTokens', tokenHash),
          {
            tokenId: tokenHash,
            uid,
            sessionId: sessionData.sessionId,
            reason: 'admin_revoked',
            revokedAt: new Date(),
            expiresAt: new Date(sessionData.tokenExpiry),
            metadata: {
              revokedBy
            }
          }
        );
        count++;
      }

      return count;
    } catch (error) {
      console.error('Error revoking user sessions:', error);
      throw new Error('Failed to revoke sessions');
    }
  }

  /**
   * Clear session from storage (on logout)
   */
  clearSession() {
    sessionStorage.removeItem(this.sessionStorageKey);
    sessionStorage.removeItem(this.tokenStorageKey);
    sessionStorage.removeItem(this.refreshTokenKey);
  }

  /**
   * Get device name from user agent
   * @param {string} userAgent - Browser user agent
   * @returns {string} - Device name
   */
  getDeviceName(userAgent) {
    if (!userAgent) return 'Unknown Device';

    if (userAgent.includes('Windows')) return 'Windows';
    if (userAgent.includes('Mac')) return 'Mac';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('iPhone')) return 'iPhone';
    if (userAgent.includes('iPad')) return 'iPad';
    if (userAgent.includes('Android')) return 'Android';
    return 'Unknown Device';
  }
}

export default new SessionManager();

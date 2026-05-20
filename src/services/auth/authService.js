// Authentication Service
// Main authentication service handling login, logout, and user management

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  getAuth
} from 'firebase/auth';
import { db, auth } from '../../firebase/firebase';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
  increment,
  Timestamp
} from 'firebase/firestore';
import sessionManager from '../session/sessionManager';
import auditLogger from './auditLogger';
import {
  ROLES,
  ROLE_PERMISSIONS,
  AUTH_CONFIG,
  ACCOUNT_STATUS,
  ERROR_CODES,
  ERROR_MESSAGES,
  LOGIN_ACTIVITY_STATUS
} from '../../utils/authConstants';
import { validateEmail, validatePassword } from '../../utils/validators/inputValidators';

class AuthService {
  /**
   * Authenticate user with email, password, and role
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} selectedRole - Role user is logging in as
   * @returns {Promise<Object>} - Session and user data
   */
  async login(email, password, selectedRole) {
    const ipAddress = await this.getClientIp();
    const userAgent = navigator.userAgent;

    try {
      // Validate inputs
      if (!validateEmail(email)) {
        await auditLogger.logLoginAttempt(
          email,
          null,
          selectedRole,
          LOGIN_ACTIVITY_STATUS.FAILED,
          ipAddress,
          userAgent,
          'Invalid email format'
        );
        throw {
          code: ERROR_CODES.INVALID_CREDENTIALS,
          message: ERROR_MESSAGES[ERROR_CODES.INVALID_CREDENTIALS]
        };
      }

      // Check rate limiting
      const rateLimitViolation = await this.checkRateLimit(email);
      if (rateLimitViolation) {
        await auditLogger.logLoginAttempt(
          email,
          null,
          selectedRole,
          LOGIN_ACTIVITY_STATUS.FAILED,
          ipAddress,
          userAgent,
          'Rate limit exceeded'
        );
        throw {
          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
          message: ERROR_MESSAGES[ERROR_CODES.RATE_LIMIT_EXCEEDED]
        };
      }

      // Get user document before Firebase auth
      const userQuery = query(
        collection(db, 'users'),
        where('email', '==', email)
      );
      const userSnapshot = await getDocs(userQuery);

      if (userSnapshot.empty) {
        await auditLogger.logLoginAttempt(
          email,
          null,
          selectedRole,
          LOGIN_ACTIVITY_STATUS.FAILED,
          ipAddress,
          userAgent,
          'User not found'
        );
        throw {
          code: ERROR_CODES.USER_NOT_FOUND,
          message: ERROR_MESSAGES[ERROR_CODES.USER_NOT_FOUND]
        };
      }

      const userDoc = userSnapshot.docs[0];
      const userData = userDoc.data();
      const uid = userData.uid;

      // Check account status
      if (userData.accountStatus === ACCOUNT_STATUS.DISABLED) {
        await auditLogger.logLoginAttempt(
          email,
          uid,
          selectedRole,
          LOGIN_ACTIVITY_STATUS.DISABLED,
          ipAddress,
          userAgent,
          'Account disabled'
        );
        throw {
          code: ERROR_CODES.ACCOUNT_DISABLED,
          message: ERROR_MESSAGES[ERROR_CODES.ACCOUNT_DISABLED]
        };
      }

      // Check if account is locked
      if (userData.accountStatus === ACCOUNT_STATUS.LOCKED) {
        const now = new Date();
        if (userData.lockedUntil && new Date(userData.lockedUntil) > now) {
          await auditLogger.logLoginAttempt(
            email,
            uid,
            selectedRole,
            LOGIN_ACTIVITY_STATUS.LOCKED,
            ipAddress,
            userAgent,
            'Account locked'
          );
          throw {
            code: ERROR_CODES.ACCOUNT_LOCKED,
            message: ERROR_MESSAGES[ERROR_CODES.ACCOUNT_LOCKED]
          };
        }
      }

      // Check role match
      if (userData.role !== selectedRole) {
        await auditLogger.logLoginAttempt(
          email,
          uid,
          selectedRole,
          LOGIN_ACTIVITY_STATUS.FAILED,
          ipAddress,
          userAgent,
          'Role mismatch'
        );
        throw {
          code: ERROR_CODES.ROLE_MISMATCH,
          message: ERROR_MESSAGES[ERROR_CODES.ROLE_MISMATCH]
        };
      }

      // Attempt Firebase authentication
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Reset failed login attempts on success
      await updateDoc(doc(db, 'users', uid), {
        failedLoginAttempts: 0,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
        lastLogin: new Date(),
        lockedUntil: null
      });

      // Create session
      const session = await sessionManager.createSession(
        firebaseUser,
        userData.role,
        userData.permissions || ROLE_PERMISSIONS[userData.role],
        ipAddress,
        userAgent
      );

      // Log successful login
      await auditLogger.logLoginAttempt(
        email,
        uid,
        userData.role,
        LOGIN_ACTIVITY_STATUS.SUCCESS,
        ipAddress,
        userAgent
      );

      return {
        success: true,
        session,
        user: {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          role: userData.role,
          permissions: userData.permissions || ROLE_PERMISSIONS[userData.role]
        }
      };
    } catch (error) {
      // Handle Firebase errors
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        // Track failed login attempts
        const userQuery = query(
          collection(db, 'users'),
          where('email', '==', email)
        );
        const userSnapshot = await getDocs(userQuery);

        if (!userSnapshot.empty) {
          const userData = userSnapshot.docs[0].data();
          const uid = userData.uid;
          const failedAttempts = (userData.failedLoginAttempts || 0) + 1;

          // Lock account after max attempts
          if (failedAttempts >= AUTH_CONFIG.MAX_LOGIN_ATTEMPTS) {
            const lockUntilTime = new Date(
              Date.now() + AUTH_CONFIG.ACCOUNT_LOCKOUT_DURATION_MS
            );

            await updateDoc(doc(db, 'users', uid), {
              failedLoginAttempts: failedAttempts,
              accountStatus: ACCOUNT_STATUS.LOCKED,
              lockedUntil: lockUntilTime
            });

            await auditLogger.logLoginAttempt(
              email,
              uid,
              selectedRole,
              LOGIN_ACTIVITY_STATUS.LOCKED,
              ipAddress,
              userAgent,
              'Account locked due to failed attempts',
              failedAttempts
            );

            throw {
              code: ERROR_CODES.ACCOUNT_LOCKED,
              message: ERROR_MESSAGES[ERROR_CODES.ACCOUNT_LOCKED]
            };
          } else {
            // Just increment failed attempts
            await updateDoc(doc(db, 'users', uid), {
              failedLoginAttempts: failedAttempts
            });

            await auditLogger.logLoginAttempt(
              email,
              uid,
              selectedRole,
              LOGIN_ACTIVITY_STATUS.FAILED,
              ipAddress,
              userAgent,
              'Invalid credentials',
              failedAttempts
            );
          }
        }

        throw {
          code: ERROR_CODES.INVALID_CREDENTIALS,
          message: ERROR_MESSAGES[ERROR_CODES.INVALID_CREDENTIALS]
        };
      }

      // Throw custom error
      if (error.code && error.message) {
        throw error;
      }

      throw {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: ERROR_MESSAGES[ERROR_CODES.INTERNAL_ERROR]
      };
    }
  }

  /**
   * Logout user
   * @returns {Promise<void>}
   */
  async logout() {
    try {
      const session = sessionManager.getCurrentSession();
      const ipAddress = await this.getClientIp();
      const userAgent = navigator.userAgent;

      // Sign out from Firebase
      await signOut(auth);

      // Deactivate session
      if (session) {
        await sessionManager.deactivateSession(session.sessionId, 'logout');

        // Log logout action
        await auditLogger.logAction(
          'user.logout',
          session.uid,
          null,
          { sessionId: session.sessionId },
          ipAddress,
          userAgent,
          'success'
        );
      }

      // Clear session storage
      sessionManager.clearSession();
    } catch (error) {
      console.error('Error during logout:', error);
      // Clear session storage even if error occurs
      sessionManager.clearSession();
      throw error;
    }
  }

  /**
   * Create a new user (admin action)
   * @param {Object} userData - User data
   * @param {string} createdBy - Admin UID
   * @returns {Promise<Object>} - Created user data
   */
  async createUser(userData, createdBy) {
    const ipAddress = await this.getClientIp();
    const userAgent = navigator.userAgent;

    try {
      // Validate password
      const passwordValidation = validatePassword(userData.password);
      if (!passwordValidation.isValid) {
        throw {
          code: ERROR_CODES.WEAK_PASSWORD,
          message: passwordValidation.errors[0]
        };
      }

      // Validate email
      if (!validateEmail(userData.email)) {
        throw {
          code: ERROR_CODES.INVALID_EMAIL,
          message: ERROR_MESSAGES[ERROR_CODES.INVALID_EMAIL]
        };
      }

      // Create Firebase user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        userData.email,
        userData.password
      );

      const firebaseUser = userCredential.user;
      const uid = firebaseUser.uid;

      // Update Firebase profile
      await updateProfile(firebaseUser, {
        displayName: userData.name
      });

      // Determine permissions based on role
      const permissions = userData.permissions || ROLE_PERMISSIONS[userData.role] || [];

      // Create Firestore user document
      const userDoc = {
        uid,
        email: userData.email,
        name: userData.name,
        role: userData.role,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
        permissions,
        phone: userData.phone || null,
        createdBy,
        createdAt: new Date(),
        lastLogin: null,
        lastPasswordChange: new Date(),
        failedLoginAttempts: 0,
        loginCount: 0,
        metadata: {
          lastActivity: null,
          deviceInfo: null
        }
      };

      await setDoc(doc(db, 'users', uid), userDoc);

      // Log user creation
      await auditLogger.logUserCreation(
        createdBy,
        uid,
        {
          email: userData.email,
          name: userData.name,
          role: userData.role
        },
        ipAddress,
        userAgent
      );

      return {
        success: true,
        user: {
          uid,
          email: userData.email,
          name: userData.name,
          role: userData.role,
          accountStatus: ACCOUNT_STATUS.ACTIVE
        }
      };
    } catch (error) {
      console.error('Error creating user:', error);

      if (error.code === 'auth/email-already-in-use') {
        throw {
          code: ERROR_CODES.EMAIL_ALREADY_EXISTS,
          message: ERROR_MESSAGES[ERROR_CODES.EMAIL_ALREADY_EXISTS]
        };
      }

      if (error.code && error.message) {
        throw error;
      }

      throw {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: ERROR_MESSAGES[ERROR_CODES.INTERNAL_ERROR]
      };
    }
  }

  /**
   * Disable user account
   * @param {string} uid - User UID
   * @param {string} disabledBy - Admin UID
   * @param {string} reason - Reason for disabling
   * @returns {Promise<void>}
   */
  async disableUser(uid, disabledBy, reason) {
    const ipAddress = await this.getClientIp();
    const userAgent = navigator.userAgent;

    try {
      await updateDoc(doc(db, 'users', uid), {
        accountStatus: ACCOUNT_STATUS.DISABLED,
        disabledAt: new Date(),
        disabledBy
      });

      // Revoke all sessions
      const revokedCount = await sessionManager.revokeAllUserSessions(uid, disabledBy);

      // Log action
      await auditLogger.logAccountDisable(
        disabledBy,
        uid,
        reason,
        ipAddress,
        userAgent
      );
    } catch (error) {
      console.error('Error disabling user:', error);
      throw error;
    }
  }

  /**
   * Check rate limiting for login attempts
   * @param {string} email - User email
   * @returns {Promise<boolean>} - Whether rate limit exceeded
   */
  async checkRateLimit(email) {
    try {
      const now = new Date();
      const windowStart = new Date(now.getTime() - AUTH_CONFIG.LOGIN_ATTEMPT_WINDOW_MS);

      const q = query(
        collection(db, 'loginActivity'),
        where('email', '==', email),
        where('status', '==', LOGIN_ACTIVITY_STATUS.FAILED),
        where('timestamp', '>=', windowStart)
      );

      const snapshot = await getDocs(q);
      return snapshot.size >= AUTH_CONFIG.MAX_LOGIN_ATTEMPTS;
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return false;
    }
  }

  /**
   * Get user by UID
   * @param {string} uid - User UID
   * @returns {Promise<Object|null>} - User data or null
   */
  async getUser(uid) {
    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        return {
          uid: userSnap.id,
          ...userSnap.data()
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting user:', error);
      throw error;
    }
  }

  /**
   * Get client IP address
   * @returns {Promise<string>} - Client IP or 'unknown'
   */
  async getClientIp() {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip || 'unknown';
    } catch (error) {
      return 'unknown';
    }
  }

  /**
   * Update user profile
   * @param {string} uid - User UID
   * @param {Object} updates - Fields to update
   * @param {string} updatedBy - Admin UID
   * @returns {Promise<void>}
   */
  async updateUserProfile(uid, updates, updatedBy) {
    const ipAddress = await this.getClientIp();
    const userAgent = navigator.userAgent;

    try {
      const user = await this.getUser(uid);
      const changes = {};

      // Track what changed
      for (const key in updates) {
        if (user[key] !== updates[key]) {
          changes[key] = {
            old: user[key],
            new: updates[key]
          };
        }
      }

      await updateDoc(doc(db, 'users', uid), updates);

      // Log update
      await auditLogger.logUserUpdate(
        updatedBy,
        uid,
        changes,
        ipAddress,
        userAgent
      );
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }
}

export default new AuthService();

// Audit Logger Service
// Logs all security-relevant actions for audit trail

import { db } from '../../firebase/firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  startAfter,
  Query
} from 'firebase/firestore';
import { AUDIT_ACTIONS, LOGIN_ACTIVITY_STATUS } from '../../utils/authConstants';

class AuditLogger {
  /**
   * Log an audit action
   * @param {string} action - Action type from AUDIT_ACTIONS
   * @param {string} performedBy - UID of user performing action
   * @param {string} targetUser - UID of affected user (optional)
   * @param {Object} changes - Object describing what changed
   * @param {string} ipAddress - Client IP address
   * @param {string} userAgent - Browser user agent
   * @param {string} status - Status: 'success' or 'failed'
   * @param {string} reason - Reason for action (optional)
   * @returns {Promise<string>} - Document ID
   */
  async logAction(
    action,
    performedBy,
    targetUser = null,
    changes = {},
    ipAddress = null,
    userAgent = null,
    status = 'success',
    reason = null
  ) {
    try {
      const logEntry = {
        action,
        performedBy,
        targetUser,
        changes,
        timestamp: serverTimestamp(),
        ipAddress,
        userAgent,
        status,
        metadata: {
          reason
        }
      };

      const docRef = await addDoc(collection(db, 'auditLogs'), logEntry);
      return docRef.id;
    } catch (error) {
      console.error('Error logging audit action:', error);
      throw error;
    }
  }

  /**
   * Log a login attempt
   * @param {string} email - User email
   * @param {string} uid - User UID
   * @param {string} role - User role
   * @param {string} status - Status: 'success', 'failed', 'locked', 'disabled'
   * @param {string} ipAddress - Client IP address
   * @param {string} userAgent - Browser user agent
   * @param {string} reason - Reason for failure (optional)
   * @param {number} attemptCount - Sequential failed attempts
   * @returns {Promise<string>} - Document ID
   */
  async logLoginAttempt(
    email,
    uid = null,
    role = null,
    status = LOGIN_ACTIVITY_STATUS.SUCCESS,
    ipAddress = null,
    userAgent = null,
    reason = null,
    attemptCount = 0
  ) {
    try {
      const activityEntry = {
        uid,
        email,
        role,
        timestamp: serverTimestamp(),
        status,
        reason,
        ipAddress,
        userAgent,
        attemptCount,
        metadata: {
          deviceInfo: this.getDeviceInfo(userAgent)
        }
      };

      const docRef = await addDoc(collection(db, 'loginActivity'), activityEntry);

      // Also log as audit action
      if (status === LOGIN_ACTIVITY_STATUS.SUCCESS && uid) {
        await this.logAction(
          AUDIT_ACTIONS.LOGIN_SUCCESS,
          uid,
          null,
          { email },
          ipAddress,
          userAgent,
          'success'
        );
      } else if (status === LOGIN_ACTIVITY_STATUS.FAILED) {
        await this.logAction(
          AUDIT_ACTIONS.LOGIN_FAILED,
          uid,
          null,
          { email, reason },
          ipAddress,
          userAgent,
          'failed'
        );
      }

      return docRef.id;
    } catch (error) {
      console.error('Error logging login attempt:', error);
      throw error;
    }
  }

  /**
   * Log user creation
   * @param {string} performedBy - Admin UID
   * @param {string} newUserId - New user UID
   * @param {Object} userData - User data created
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logUserCreation(
    performedBy,
    newUserId,
    userData,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.USER_CREATED,
      performedBy,
      newUserId,
      {
        email: userData.email,
        name: userData.name,
        role: userData.role
      },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log user update
   * @param {string} performedBy - Admin UID
   * @param {string} targetUserId - User being updated
   * @param {Object} changes - What changed
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logUserUpdate(
    performedBy,
    targetUserId,
    changes,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.USER_UPDATED,
      performedBy,
      targetUserId,
      changes,
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log user deletion
   * @param {string} performedBy - Admin UID
   * @param {string} targetUserId - User deleted
   * @param {string} reason - Reason for deletion
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logUserDeletion(
    performedBy,
    targetUserId,
    reason,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.USER_DELETED,
      performedBy,
      targetUserId,
      { reason },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log account disable
   * @param {string} performedBy - Admin UID
   * @param {string} targetUserId - User disabled
   * @param {string} reason - Reason for disabling
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logAccountDisable(
    performedBy,
    targetUserId,
    reason,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.USER_DISABLED,
      performedBy,
      targetUserId,
      { reason },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log role change
   * @param {string} performedBy - Admin UID
   * @param {string} targetUserId - User whose role changed
   * @param {string} oldRole - Previous role
   * @param {string} newRole - New role
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logRoleChange(
    performedBy,
    targetUserId,
    oldRole,
    newRole,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.ROLE_CHANGED,
      performedBy,
      targetUserId,
      { oldRole, newRole },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log password change
   * @param {string} uid - User UID
   * @param {string} changedBy - UID of person who changed it (admin) or same as uid for self
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logPasswordChange(
    uid,
    changedBy,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.PASSWORD_CHANGED,
      changedBy,
      uid,
      { changedBy },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log session revocation
   * @param {string} performedBy - Admin UID
   * @param {string} targetUserId - User whose session was revoked
   * @param {string} sessionId - Session ID
   * @param {string} reason - Reason for revocation
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logSessionRevocation(
    performedBy,
    targetUserId,
    sessionId,
    reason,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.SESSION_REVOKED,
      performedBy,
      targetUserId,
      { sessionId, reason },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Log account lock
   * @param {string} uid - User UID
   * @param {string} reason - Reason for lock
   * @param {string} ipAddress - Client IP
   * @param {string} userAgent - Browser user agent
   * @returns {Promise<string>} - Document ID
   */
  async logAccountLock(
    uid,
    reason,
    ipAddress,
    userAgent
  ) {
    return this.logAction(
      AUDIT_ACTIONS.ACCOUNT_LOCKED,
      uid,
      uid,
      { reason },
      ipAddress,
      userAgent,
      'success'
    );
  }

  /**
   * Get login activity for a user
   * @param {string} uid - User UID
   * @param {number} pageSize - Number of records per page
   * @param {Object} lastDoc - Last document for pagination
   * @returns {Promise<Array>} - Login activity records
   */
  async getUserLoginActivity(uid, pageSize = 20, lastDoc = null) {
    try {
      let q;

      if (lastDoc) {
        q = query(
          collection(db, 'loginActivity'),
          where('uid', '==', uid),
          orderBy('timestamp', 'desc'),
          startAfter(lastDoc),
          limit(pageSize)
        );
      } else {
        q = query(
          collection(db, 'loginActivity'),
          where('uid', '==', uid),
          orderBy('timestamp', 'desc'),
          limit(pageSize)
        );
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp
      }));
    } catch (error) {
      console.error('Error fetching login activity:', error);
      throw error;
    }
  }

  /**
   * Get audit logs
   * @param {Object} filters - Filter criteria
   * @param {number} pageSize - Number of records per page
   * @param {Object} lastDoc - Last document for pagination
   * @returns {Promise<Array>} - Audit logs
   */
  async getAuditLogs(filters = {}, pageSize = 50, lastDoc = null) {
    try {
      let constraints = [];

      if (filters.action) {
        constraints.push(where('action', '==', filters.action));
      }

      if (filters.performedBy) {
        constraints.push(where('performedBy', '==', filters.performedBy));
      }

      if (filters.targetUser) {
        constraints.push(where('targetUser', '==', filters.targetUser));
      }

      if (filters.status) {
        constraints.push(where('status', '==', filters.status));
      }

      constraints.push(orderBy('timestamp', 'desc'));

      if (lastDoc) {
        constraints.push(startAfter(lastDoc));
      }

      constraints.push(limit(pageSize));

      const q = query(collection(db, 'auditLogs'), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp
      }));
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      throw error;
    }
  }

  /**
   * Get device info from user agent
   * @param {string} userAgent - Browser user agent
   * @returns {string} - Device info
   */
  getDeviceInfo(userAgent) {
    if (!userAgent) return 'Unknown';

    const devices = [
      { pattern: 'Windows', name: 'Windows' },
      { pattern: 'Mac', name: 'macOS' },
      { pattern: 'Linux', name: 'Linux' },
      { pattern: 'iPhone', name: 'iPhone' },
      { pattern: 'iPad', name: 'iPad' },
      { pattern: 'Android', name: 'Android' }
    ];

    for (const device of devices) {
      if (userAgent.includes(device.pattern)) {
        return device.name;
      }
    }

    return 'Unknown';
  }
}

export default new AuditLogger();

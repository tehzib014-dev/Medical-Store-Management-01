// Authentication Constants and Configuration
// Define roles, permissions, error codes, and configuration

export const ROLES = {
  SUPER_ADMIN: 'superAdmin',
  ADMIN: 'admin',
  STAFF: 'staff'
};

export const ROLE_LEVELS = {
  superAdmin: 3,
  admin: 2,
  staff: 1
};

// Permission structure: module.action
export const PERMISSIONS = {
  // User Management
  USERS_CREATE: 'users.create',
  USERS_READ: 'users.read',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_RESET_PASSWORD: 'users.reset_password',
  USERS_DISABLE: 'users.disable',
  USERS_FORCE_LOGOUT: 'users.force_logout',
  USERS_REVOKE_SESSION: 'users.revoke_session',

  // Inventory
  INVENTORY_CREATE: 'inventory.create',
  INVENTORY_READ: 'inventory.read',
  INVENTORY_UPDATE: 'inventory.update',
  INVENTORY_DELETE: 'inventory.delete',

  // Billing
  BILLING_CREATE: 'billing.create',
  BILLING_READ: 'billing.read',
  BILLING_UPDATE: 'billing.update',
  BILLING_DELETE: 'billing.delete',
  BILLING_APPROVE: 'billing.approve',

  // Purchases
  PURCHASES_CREATE: 'purchases.create',
  PURCHASES_READ: 'purchases.read',
  PURCHASES_UPDATE: 'purchases.update',
  PURCHASES_DELETE: 'purchases.delete',

  // Reports
  REPORTS_VIEW: 'reports.view',
  REPORTS_EXPORT: 'reports.export',
  REPORTS_ADMIN: 'reports.admin',

  // Settings
  SETTINGS_MANAGE: 'settings.manage',
  AUDIT_LOGS_VIEW: 'audit_logs.view'
};

// Role-Permission Matrix
export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: [
    // All permissions
    PERMISSIONS.USERS_CREATE,
    PERMISSIONS.USERS_READ,
    PERMISSIONS.USERS_UPDATE,
    PERMISSIONS.USERS_DELETE,
    PERMISSIONS.USERS_RESET_PASSWORD,
    PERMISSIONS.USERS_DISABLE,
    PERMISSIONS.USERS_FORCE_LOGOUT,
    PERMISSIONS.USERS_REVOKE_SESSION,
    PERMISSIONS.INVENTORY_CREATE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_UPDATE,
    PERMISSIONS.INVENTORY_DELETE,
    PERMISSIONS.BILLING_CREATE,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.BILLING_UPDATE,
    PERMISSIONS.BILLING_DELETE,
    PERMISSIONS.BILLING_APPROVE,
    PERMISSIONS.PURCHASES_CREATE,
    PERMISSIONS.PURCHASES_READ,
    PERMISSIONS.PURCHASES_UPDATE,
    PERMISSIONS.PURCHASES_DELETE,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.REPORTS_ADMIN,
    PERMISSIONS.SETTINGS_MANAGE,
    PERMISSIONS.AUDIT_LOGS_VIEW
  ],

  [ROLES.ADMIN]: [
    // User Management - limited to staff
    PERMISSIONS.USERS_CREATE,
    PERMISSIONS.USERS_READ,
    PERMISSIONS.USERS_UPDATE,
    PERMISSIONS.USERS_DISABLE,
    PERMISSIONS.USERS_RESET_PASSWORD,

    // Inventory
    PERMISSIONS.INVENTORY_CREATE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_UPDATE,
    PERMISSIONS.INVENTORY_DELETE,

    // Billing
    PERMISSIONS.BILLING_CREATE,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.BILLING_UPDATE,
    PERMISSIONS.BILLING_APPROVE,

    // Purchases
    PERMISSIONS.PURCHASES_CREATE,
    PERMISSIONS.PURCHASES_READ,
    PERMISSIONS.PURCHASES_UPDATE,

    // Reports
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_ADMIN,

    // Audit
    PERMISSIONS.AUDIT_LOGS_VIEW
  ],

  [ROLES.STAFF]: [
    // Inventory
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_CREATE,
    PERMISSIONS.INVENTORY_UPDATE,

    // Billing
    PERMISSIONS.BILLING_CREATE,
    PERMISSIONS.BILLING_READ,

    // Purchases
    PERMISSIONS.PURCHASES_READ
  ]
};

// Authentication Configuration
export const AUTH_CONFIG = {
  // Session expiration: 6 hours
  SESSION_EXPIRY_MS: 6 * 60 * 60 * 1000,

  // Idle timeout: 30 minutes
  IDLE_TIMEOUT_MS: 30 * 60 * 1000,

  // Login rate limiting: 5 attempts per 15 minutes
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_ATTEMPT_WINDOW_MS: 15 * 60 * 1000,

  // Account lockout duration: 15 minutes
  ACCOUNT_LOCKOUT_DURATION_MS: 15 * 60 * 1000,

  // Token refresh buffer: refresh 5 minutes before expiry
  TOKEN_REFRESH_BUFFER_MS: 5 * 60 * 1000,

  // Password policy
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_REQUIRE_UPPERCASE: true,
  PASSWORD_REQUIRE_LOWERCASE: true,
  PASSWORD_REQUIRE_NUMBERS: true,
  PASSWORD_REQUIRE_SPECIAL: true,

  // Security headers
  SECURE_COOKIE_OPTIONS: {
    secure: true,
    httpOnly: true,
    sameSite: 'Strict',
    path: '/',
    maxAge: 6 * 60 * 60 * 1000 // 6 hours
  }
};

// Account Status
export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  DISABLED: 'disabled',
  LOCKED: 'locked',
  PENDING: 'pending'
};

// Error Codes
export const ERROR_CODES = {
  // Authentication errors
  INVALID_CREDENTIALS: 'AUTH_001',
  USER_NOT_FOUND: 'AUTH_002',
  ACCOUNT_DISABLED: 'AUTH_003',
  ACCOUNT_LOCKED: 'AUTH_004',
  SESSION_EXPIRED: 'AUTH_005',
  UNAUTHORIZED_ACCESS: 'AUTH_006',
  INVALID_ROLE: 'AUTH_007',
  PERMISSION_DENIED: 'AUTH_008',
  TOKEN_REVOKED: 'AUTH_009',
  RATE_LIMIT_EXCEEDED: 'AUTH_010',
  WEAK_PASSWORD: 'AUTH_011',
  EMAIL_ALREADY_EXISTS: 'AUTH_012',
  INVALID_EMAIL: 'AUTH_013',
  ROLE_MISMATCH: 'AUTH_014',
  TWO_FACTOR_REQUIRED: 'AUTH_015',
  INVALID_TWO_FACTOR: 'AUTH_016',
  NO_PERMISSION_TO_CREATE_ROLE: 'AUTH_017',

  // Server errors
  INTERNAL_ERROR: 'ERR_500',
  FIRESTORE_ERROR: 'ERR_DB_001',
  FIREBASE_ERROR: 'ERR_FB_001'
};

// Error Messages
export const ERROR_MESSAGES = {
  [ERROR_CODES.INVALID_CREDENTIALS]: 'Email or password is incorrect. Please try again.',
  [ERROR_CODES.USER_NOT_FOUND]: 'User account not found.',
  [ERROR_CODES.ACCOUNT_DISABLED]: 'This account has been disabled. Contact your administrator.',
  [ERROR_CODES.ACCOUNT_LOCKED]: 'Account temporarily locked due to multiple failed login attempts. Please try again later.',
  [ERROR_CODES.SESSION_EXPIRED]: 'Your session has expired. Please log in again.',
  [ERROR_CODES.UNAUTHORIZED_ACCESS]: 'You do not have permission to access this resource.',
  [ERROR_CODES.INVALID_ROLE]: 'Invalid role selected. Please try again.',
  [ERROR_CODES.PERMISSION_DENIED]: 'You do not have the required permissions for this action.',
  [ERROR_CODES.TOKEN_REVOKED]: 'Your session token has been revoked. Please log in again.',
  [ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Too many login attempts. Please try again later.',
  [ERROR_CODES.WEAK_PASSWORD]: 'Password does not meet security requirements.',
  [ERROR_CODES.EMAIL_ALREADY_EXISTS]: 'Email address is already registered.',
  [ERROR_CODES.INVALID_EMAIL]: 'Please enter a valid email address.',
  [ERROR_CODES.ROLE_MISMATCH]: 'The role you selected does not match your account. Access denied.',
  [ERROR_CODES.TWO_FACTOR_REQUIRED]: 'Two-factor authentication code required.',
  [ERROR_CODES.INVALID_TWO_FACTOR]: 'Invalid or expired two-factor authentication code.',
  [ERROR_CODES.NO_PERMISSION_TO_CREATE_ROLE]: 'You do not have permission to create users with this role.',
  [ERROR_CODES.INTERNAL_ERROR]: 'An unexpected error occurred. Please try again.',
  [ERROR_CODES.FIRESTORE_ERROR]: 'Database operation failed. Please try again.',
  [ERROR_CODES.FIREBASE_ERROR]: 'Authentication service error. Please try again.'
};

// Login Activity Status
export const LOGIN_ACTIVITY_STATUS = {
  SUCCESS: 'success',
  FAILED: 'failed',
  LOCKED: 'locked',
  DISABLED: 'disabled'
};

// Audit Log Actions
export const AUDIT_ACTIONS = {
  LOGIN_SUCCESS: 'user.login_success',
  LOGIN_FAILED: 'user.login_failed',
  LOGOUT: 'user.logout',
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',
  USER_DISABLED: 'user.disabled',
  USER_ENABLED: 'user.enabled',
  PASSWORD_CHANGED: 'user.password_changed',
  PASSWORD_RESET: 'user.password_reset',
  SESSION_REVOKED: 'session.revoked',
  ROLE_CHANGED: 'user.role_changed',
  PERMISSION_CHANGED: 'user.permission_changed',
  ACCOUNT_LOCKED: 'user.account_locked',
  ACCOUNT_UNLOCKED: 'user.account_unlocked'
};

// Routes
export const PROTECTED_ROUTES = {
  SUPER_ADMIN: '/super-admin',
  ADMIN: '/admin',
  STAFF: '/staff',
  LOGIN: '/login',
  UNAUTHORIZED: '/unauthorized',
  SESSION_EXPIRED: '/session-expired'
};

export default {
  ROLES,
  ROLE_LEVELS,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  AUTH_CONFIG,
  ACCOUNT_STATUS,
  ERROR_CODES,
  ERROR_MESSAGES,
  LOGIN_ACTIVITY_STATUS,
  AUDIT_ACTIONS,
  PROTECTED_ROUTES
};

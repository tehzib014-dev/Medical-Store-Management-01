# Medical Store Management - Enterprise-Level Authentication Architecture

## Overview
This document outlines the complete authentication and authorization system built with Firebase, designed for enterprise-grade security with role-based access control (RBAC).

---

## System Architecture

### Authentication Flow
```
User Input (Email, Password, Role)
    ↓
Credentials Validation
    ↓
Firebase Auth Login
    ↓
User Document Verification
    ↓
Role & Permissions Check
    ↓
Session Creation & Token Generation
    ↓
Redirect to Role-Specific Dashboard
```

### Session Lifecycle
```
Login
    ↓
Create Session (6-hour expiration)
    ↓
Store in sessionStorage
    ↓
Active Usage (auto-refresh before expiration)
    ↓
Idle Detection (30 minutes auto-logout)
    ↓
Logout/Expiration
    ↓
Revoke Token → Add to Blacklist
    ↓
Clear Storage → Redirect to Login
```

---

## Database Structure (Firestore)

### Collections Overview
```
firestore/
├── users/                    # User accounts and profiles
├── roles/                    # Role definitions
├── permissions/              # Permission definitions
├── sessions/                 # Active sessions
├── blacklistedTokens/        # Revoked tokens
├── loginActivity/            # Login attempts and history
├── auditLogs/                # System audit trail
└── userManagement/           # Admin-created users tracking
```

### Document Schemas

#### 1. users Collection
```
users/{uid}
├── uid: string              # Firebase UID
├── email: string            # User email
├── name: string             # User name
├── role: string             # Role: "superAdmin" | "admin" | "staff"
├── accountStatus: string    # "active" | "disabled" | "locked"
├── permissions: string[]    # Array of permission codes
├── phone: string (optional)
├── avatar: string (optional)
├── createdBy: string        # UID of creator (admin/superAdmin)
├── createdAt: timestamp
├── lastLogin: timestamp
├── lastPasswordChange: timestamp
├── passwordResetToken: string (optional)
├── passwordResetExpiry: timestamp (optional)
├── failedLoginAttempts: number  # For account lockout
├── lockedUntil: timestamp (optional)
├── twoFactorEnabled: boolean
├── twoFactorSecret: string (optional, encrypted)
└── metadata:
    ├── loginCount: number
    ├── lastActivity: timestamp
    └── deviceInfo: string (optional)
```

#### 2. roles Collection
```
roles/{roleId}
├── id: string               # "superAdmin" | "admin" | "staff"
├── name: string
├── description: string
├── permissions: string[]    # Array of permission IDs
├── level: number           # Hierarchy: 3=superAdmin, 2=admin, 1=staff
└── createdAt: timestamp
```

#### 3. permissions Collection
```
permissions/{permissionId}
├── id: string              # "users.create", "users.delete", "reports.view", etc.
├── name: string
├── description: string
├── module: string          # "users", "inventory", "billing", "reports"
├── action: string          # "create", "read", "update", "delete"
├── requiresApproval: boolean
└── createdAt: timestamp
```

#### 4. sessions Collection
```
sessions/{sessionId}
├── sessionId: string       # Unique session identifier (UUID)
├── uid: string             # User UID
├── email: string           # User email
├── role: string            # User role at login time
├── accessToken: string (hashed) # JWT token (hashed)
├── refreshToken: string (hashed)
├── tokenExpiry: timestamp  # When token expires
├── createdAt: timestamp
├── lastActivity: timestamp # For idle timeout
├── ipAddress: string       # Client IP
├── userAgent: string       # Browser/device info
├── isActive: boolean
└── metadata:
    ├── deviceName: string
    └── location: string (optional)
```

#### 5. blacklistedTokens Collection
```
blacklistedTokens/{tokenId}
├── tokenId: string         # Token hash
├── uid: string
├── sessionId: string
├── reason: string          # "logout" | "expiry" | "revoked" | "security"
├── revokedAt: timestamp
├── expiresAt: timestamp    # Auto-delete after expiry
└── metadata:
    └── revokedBy: string (optional, for admin actions)
```

#### 6. loginActivity Collection
```
loginActivity/{activityId}
├── uid: string
├── email: string
├── role: string
├── timestamp: timestamp
├── status: string          # "success" | "failed" | "locked"
├── reason: string          # For failures/locks
├── ipAddress: string
├── userAgent: string
├── attemptCount: number    # Sequential failed attempts
└── metadata:
    └── deviceInfo: string
```

#### 7. auditLogs Collection
```
auditLogs/{logId}
├── action: string          # "user.created", "user.deleted", "role.changed", etc.
├── performedBy: string     # UID of actor
├── targetUser: string      # UID of affected user (if applicable)
├── changes: object         # Before/after values
├── timestamp: timestamp
├── ipAddress: string
├── userAgent: string
├── status: string          # "success" | "failed"
└── metadata:
    └── reason: string (optional)
```

---

## Role Hierarchy & Permissions

### Role Levels
```
Level 3: Super Admin (Highest)
  ├── All permissions
  ├── Create/delete admins
  ├── Force logout any user
  ├── Revoke sessions
  ├── View all audit logs
  └── System-wide controls

Level 2: Admin
  ├── Create/manage staff
  ├── View staff activity
  ├── Disable staff accounts
  ├── Manage inventory
  ├── View reports
  └── Cannot access super admin settings

Level 1: Staff (Lowest)
  ├── Use assigned modules
  ├── Cannot create users
  ├── Cannot access admin routes
  ├── Limited data access
  └── No system settings
```

### Permission Matrix
```
                    SuperAdmin  Admin  Staff
User Management:
  - Create User       ✓          ✓*     ✗
  - Edit User         ✓          ✓*     ✗
  - Delete User       ✓          ✗      ✗
  - Reset Password    ✓          ✓*     ✗
  - Disable Account   ✓          ✓*     ✗
  - Force Logout      ✓          ✗      ✗
  - Revoke Session    ✓          ✗      ✗

Inventory:
  - View              ✓          ✓      ✓
  - Create            ✓          ✓      ✓*
  - Edit              ✓          ✓      ✓*
  - Delete            ✓          ✓      ✗

Billing:
  - View              ✓          ✓      ✓
  - Create Invoice    ✓          ✓      ✓
  - View Reports      ✓          ✓      ✓*
  - Approve           ✓          ✓*     ✗

Reports:
  - View All          ✓          ✓*     ✗
  - Export            ✓          ✓      ✗

* Admin limited to staff-created records only
```

---

## Security Implementation

### Password Security
- ✓ Min 8 characters
- ✓ Must contain uppercase, lowercase, number
- ✓ Must contain special character
- ✓ Password hashing via Firebase (bcrypt)
- ✓ Password reset via secure token

### Session Security
- ✓ HTTPS only
- ✓ Secure, HTTPOnly cookies (optional)
- ✓ 6-hour session expiration
- ✓ 30-minute idle timeout
- ✓ Token rotation on refresh
- ✓ CSRF protection via tokens
- ✓ XSS prevention via Content-Security-Policy

### Login Security
- ✓ Rate limiting: 5 attempts per 15 minutes
- ✓ Account lockout: 15 minutes after 5 failed attempts
- ✓ Failed login tracking
- ✓ Login activity logging
- ✓ Suspicious activity detection
- ✓ Device/IP tracking

### Data Security
- ✓ Role-based Firestore rules
- ✓ Encrypted sensitive fields
- ✓ Audit logging for all changes
- ✓ Field-level access control

### OWASP Compliance
- ✓ A01: Broken Access Control (RBAC + Route Guards)
- ✓ A02: Cryptographic Failures (HTTPS + Token Hashing)
- ✓ A03: Injection (Input validation + Firestore rules)
- ✓ A04: Insecure Design (Security by design)
- ✓ A05: Security Misconfiguration (Firebase security rules)
- ✓ A07: Authentication Failures (Rate limiting + MFA ready)
- ✓ A08: Data Integrity Failures (Audit logs)
- ✓ A09: CORS (Configured properly)
- ✓ A10: SSRF (Not applicable for client-side app)

---

## Token Structure (JWT)

### Access Token Payload
```json
{
  "uid": "user-uuid",
  "email": "user@example.com",
  "role": "admin",
  "permissions": ["users.create", "users.read", "inventory.view"],
  "sessionId": "session-uuid",
  "iat": 1234567890,
  "exp": 1234571490,
  "iss": "medical-store-auth",
  "aud": "medical-store-app"
}
```

### Token Validation Flow
```
Request Received
    ↓
Extract Token from Header
    ↓
Validate Signature
    ↓
Check Expiration
    ↓
Check Blacklist
    ↓
Verify Role & Permissions
    ↓
Check Session Activity
    ↓
Grant/Deny Access
```

---

## Middleware Chain

```
Request
    ↓
1. CORS Middleware
    ↓
2. Rate Limit Middleware
    ↓
3. Auth Token Extraction
    ↓
4. Token Validation
    ↓
5. Session Verification
    ↓
6. Role Authorization
    ↓
7. Permission Check
    ↓
8. Activity Logging
    ↓
Route Handler
```

---

## Protected Routes Structure

### Public Routes
- `/login` - Login page
- `/unauthorized` - Unauthorized page
- `/session-expired` - Session expired page

### Protected Routes
```
/super-admin/**
  ├── /dashboard
  ├── /users
  ├── /roles
  ├── /audit-logs
  └── /system-settings

/admin/**
  ├── /dashboard
  ├── /staff-management
  ├── /inventory (with restrictions)
  ├── /reports (admin only)
  └── /billing

/staff/**
  ├── /dashboard
  ├── /inventory
  ├── /billing
  └── /sales
```

---

## API Response Structure

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "AUTH_001",
    "message": "Invalid credentials",
    "details": "Email or password incorrect"
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Error Codes
- `AUTH_001` - Invalid credentials
- `AUTH_002` - User not found
- `AUTH_003` - Account disabled
- `AUTH_004` - Account locked
- `AUTH_005` - Session expired
- `AUTH_006` - Unauthorized access
- `AUTH_007` - Invalid role
- `AUTH_008` - Permission denied
- `AUTH_009` - Token revoked
- `AUTH_010` - Rate limit exceeded

---

## Implementation Phases

### Phase 1: Foundation (This Implementation)
- ✓ Database schema setup
- ✓ Firebase security rules
- ✓ Authentication service
- ✓ Session management
- ✓ Route protection
- ✓ UI components

### Phase 2: Advanced Features (Future)
- Two-factor authentication (2FA)
- Single Sign-On (SSO)
- OAuth2 integration
- Password reset flow
- Account recovery
- Device management
- Biometric authentication

### Phase 3: Monitoring (Future)
- Real-time security monitoring
- Anomaly detection
- DDoS protection
- Bot detection
- Geographic restrictions

---

## Security Best Practices

### Development
- Use environment variables for secrets
- Never commit `.env` files
- Use HTTPS everywhere
- Enable CORS only for trusted domains
- Implement CSRF tokens
- Use security headers (CSP, X-Frame-Options, etc.)

### Deployment
- Enable Firebase App Check
- Use custom domain for Firebase Hosting
- Enable reCAPTCHA for login
- Implement WAF rules
- Monitor suspicious activities
- Regular security audits

### Operations
- Rotate secrets regularly
- Audit logs weekly
- Monitor failed login attempts
- Review user activities
- Update dependencies
- Perform penetration testing

---

## References

- [Firebase Authentication Documentation](https://firebase.google.com/docs/auth)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/start)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc7519)
- [Firebase Security Best Practices](https://firebase.google.com/docs/projects/best-practices)


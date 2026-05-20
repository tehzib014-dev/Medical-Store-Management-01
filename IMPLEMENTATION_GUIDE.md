# Authentication System - Implementation Guide

## Quick Start Guide

### Step 1: Update Firebase Configuration

First, ensure your Firebase setup is correct in [src/firebase/firebase.js](src/firebase/firebase.js):

```javascript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### Step 2: Update Environment Variables

Create `.env.local` file with:

```env
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_bucket
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_JWT_SECRET=your-super-secret-key-change-in-production
```

### Step 3: Update Firestore Security Rules

1. Go to Firebase Console → Firestore Database → Rules
2. Replace existing rules with content from [firestore.rules.new](firestore.rules.new)
3. Publish the rules

### Step 4: Update App.jsx

Update your main App.jsx to integrate authentication:

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthProvider from './context/AuthProvider';
import { ProtectedRoute, RoleProtectedRoute } from './routes/ProtectedRoutes';
import { PROTECTED_ROUTES, ROLES } from './utils/authConstants';

// Import pages
import LoginPage from './pages/LoginPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import SessionExpiredPage from './pages/SessionExpiredPage';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';

// Import other existing pages
import Dashboard from './pages/Dashboard';
import Medicines from './pages/Medicines';
import Billing from './pages/Billing';
import Purchases from './pages/Purchases';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path={PROTECTED_ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={PROTECTED_ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
          <Route path={PROTECTED_ROUTES.SESSION_EXPIRED} element={<SessionExpiredPage />} />

          {/* Super Admin Routes */}
          <Route
            path={`${PROTECTED_ROUTES.SUPER_ADMIN}/*`}
            element={
              <ProtectedRoute
                Component={SuperAdminDashboard}
                requiredRole={ROLES.SUPER_ADMIN}
              />
            }
          />

          {/* Admin Routes */}
          <Route
            path={`${PROTECTED_ROUTES.ADMIN}/*`}
            element={
              <ProtectedRoute
                Component={AdminDashboard}
                requiredRole={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}
              />
            }
          />

          {/* Staff Routes */}
          <Route
            path={`${PROTECTED_ROUTES.STAFF}/dashboard`}
            element={
              <ProtectedRoute
                Component={StaffDashboard}
                requiredRole={ROLES.STAFF}
              />
            }
          />

          {/* Protected Feature Routes */}
          <Route
            path="/medicines"
            element={
              <ProtectedRoute
                Component={Medicines}
                requiredRole={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.STAFF]}
              />
            }
          />

          <Route
            path="/billing"
            element={
              <ProtectedRoute
                Component={Billing}
                requiredRole={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.STAFF]}
              />
            }
          />

          {/* Default Route */}
          <Route path="/" element={<Navigate to={PROTECTED_ROUTES.LOGIN} />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
```

### Step 5: Create Initial Super Admin

Run this script to create the first super admin user:

```javascript
// scripts/createInitialSuperAdmin.js
import { auth, db } from '../src/firebase/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { ROLES, ROLE_PERMISSIONS, ACCOUNT_STATUS } from '../src/utils/authConstants';

async function createInitialSuperAdmin() {
  try {
    const email = 'admin@medicalstore.com';
    const password = 'Admin@123456'; // Change this!
    const name = 'Super Administrator';

    // Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;

    // Create Firestore user document
    await setDoc(doc(db, 'users', uid), {
      uid,
      email,
      name,
      role: ROLES.SUPER_ADMIN,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      permissions: ROLE_PERMISSIONS[ROLES.SUPER_ADMIN],
      createdBy: 'system',
      createdAt: new Date(),
      lastLogin: null,
      lastPasswordChange: new Date(),
      failedLoginAttempts: 0,
      metadata: {}
    });

    console.log('✅ Super Admin created successfully!');
    console.log(`Email: ${email}`);
    console.log('Password: (as you set above)');
    console.log(`UID: ${uid}`);
  } catch (error) {
    console.error('❌ Error creating super admin:', error);
  }
}

createInitialSuperAdmin();
```

---

## Architecture Overview

### File Structure

```
src/
├── components/
│   ├── auth/                 # Auth-specific components
│   │   └── LoginForm.jsx    # Login form component
│   └── common/
│       └── LoadingSpinner.jsx
│
├── context/
│   ├── AuthContext.jsx      # Auth context (existing)
│   ├── AuthProvider.jsx     # Auth provider with hooks
│   ├── ThemeContext.jsx
│   └── ToastContext.jsx
│
├── hooks/
│   └── auth/
│       └── useAuth.js       # Main auth hook
│
├── middleware/              # Auth middleware
│   └── (future use)
│
├── pages/
│   ├── LoginPage.jsx
│   ├── LoginPage.css
│   ├── UnauthorizedPage.jsx
│   ├── UnauthorizedPage.css
│   ├── SessionExpiredPage.jsx
│   ├── SessionExpiredPage.css
│   ├── SuperAdminDashboard.jsx
│   ├── AdminDashboard.jsx
│   ├── StaffDashboard.jsx
│   └── RoleDashboards.css
│
├── routes/
│   ├── AppRoutes.jsx        # Main routes
│   └── ProtectedRoutes.jsx  # Route protection components
│
├── services/
│   ├── auth/
│   │   ├── authService.js   # Main auth service
│   │   ├── auditLogger.js   # Audit logging
│   │   └── tokenUtils.js    # JWT utilities
│   ├── session/
│   │   └── sessionManager.js # Session management
│   └── (existing services)
│
├── utils/
│   ├── authConstants.js      # Constants and configs
│   └── validators/
│       └── inputValidators.js # Input validation
│
└── firebase/
    └── firebase.js           # Firebase config
```

### Data Flow

```
Login Page
    ↓
validateInputs()
    ↓
authService.login()
    ├── Validate credentials
    ├── Check rate limiting
    ├── Verify user role
    ├── Sign in with Firebase
    └── Create session
        ├── Generate JWT token
        ├── Store in sessionStorage
        └── Create Firestore session doc
    ↓
sessionManager.createSession()
    ↓
Redirect to dashboard
    ↓
AuthProvider updates context
    ↓
Protected routes check auth
    ↓
Dashboard renders with user data
```

---

## Usage Examples

### 1. Using Auth in Components

```jsx
import { useAuth } from '../hooks/auth/useAuth';

function MyComponent() {
  const { user, logout, hasPermission, hasRole, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>Welcome, {user.name}</h1>
      <p>Role: {user.role}</p>

      {hasPermission('users.create') && (
        <button>Create User</button>
      )}

      {hasRole(['admin', 'superAdmin']) && (
        <button>Admin Panel</button>
      )}

      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### 2. Protecting Routes

```jsx
<Route
  path="/admin"
  element={
    <ProtectedRoute
      Component={AdminPanel}
      requiredRole={['superAdmin', 'admin']}
      requiredPermission="admin.access"
      fallbackRoute="/unauthorized"
    />
  }
/>
```

### 3. Logging Actions

```jsx
import auditLogger from '../services/auth/auditLogger';

// Log user creation
await auditLogger.logUserCreation(
  currentUser.uid,
  newUserId,
  { email, name, role },
  ipAddress,
  userAgent
);

// Log action
await auditLogger.logAction(
  'user.role_changed',
  adminUid,
  targetUserId,
  { oldRole: 'staff', newRole: 'admin' },
  ipAddress,
  userAgent
);
```

### 4. Creating Users (Admin Function)

```jsx
import authService from '../services/auth/authService';

const handleCreateUser = async (userData) => {
  try {
    const result = await authService.createUser(
      {
        email: userData.email,
        password: userData.password,
        name: userData.name,
        role: userData.role
      },
      currentAdminUid
    );

    console.log('User created:', result.user);
  } catch (error) {
    console.error('Error:', error.message);
  }
};
```

### 5. Session Management

```jsx
import sessionManager from '../services/session/sessionManager';

// Get current session
const session = sessionManager.getCurrentSession();

// Check if session is valid
const isValid = sessionManager.isSessionValid();

// Check for idle timeout
const isIdle = sessionManager.isSessionIdle();

// Refresh token
await sessionManager.refreshAccessToken(sessionId);

// Logout
await sessionManager.deactivateSession(sessionId, 'logout');
```

---

## Security Best Practices

### 1. Always Validate on Backend

```javascript
// ✓ Good
async loginUser(email, password, role) {
  // Validate on server
  // Compare with database
  // Check role permission
  // Return token
}

// ✗ Bad
const isAdmin = user.role === 'admin'; // Don't trust client
```

### 2. Never Store Sensitive Data in localStorage

```javascript
// ✓ Good - Use sessionStorage for temporary data
sessionStorage.setItem('session', JSON.stringify(sessionData));

// ✗ Bad - Vulnerable to XSS
localStorage.setItem('token', token);
```

### 3. Always Hash Sensitive Data

```javascript
// ✓ Good
const tokenHash = hashToken(accessToken);
await saveToFirebase(tokenHash);

// ✗ Bad
await saveToFirebase(accessToken); // Exposed if DB compromised
```

### 4. Validate User Input

```javascript
import { validateEmail, validatePassword } from './validators';

// ✓ Good
const errors = validateEmail(email);
const pwdErrors = validatePassword(password);

// ✗ Bad
setFormData(unsanitizedInput); // XSS vulnerability
```

### 5. Implement Rate Limiting

```javascript
// ✓ Good
const rateLimited = await checkRateLimit(email);
if (rateLimited) throw error;

// ✗ Bad
// No rate limiting - vulnerable to brute force
```

### 6. Log All Critical Actions

```javascript
// ✓ Good
await auditLogger.logAction('user.created', adminId, ...);
await auditLogger.logLoginAttempt(email, uid, ...);

// ✗ Bad
// No logging - can't trace incidents
```

---

## Common Tasks

### Task 1: Create a New User (Admin)

```jsx
import { useAuth } from '../hooks/auth/useAuth';
import authService from '../services/auth/authService';

function CreateUserForm() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({...});

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const result = await authService.createUser(formData, user.uid);
      toast.success('User created successfully');
      // Refresh user list
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
    </form>
  );
}
```

### Task 2: Disable User Account (Admin)

```jsx
import authService from '../services/auth/authService';

const handleDisableUser = async (uid) => {
  try {
    await authService.disableUser(uid, currentAdminUid, 'User violation');
    toast.success('User account disabled');
  } catch (error) {
    toast.error('Failed to disable user');
  }
};
```

### Task 3: Revoke User Sessions (Admin)

```jsx
import sessionManager from '../services/session/sessionManager';

const handleRevokeAllSessions = async (uid) => {
  try {
    const count = await sessionManager.revokeAllUserSessions(uid, adminUid);
    toast.success(`Revoked ${count} sessions`);
  } catch (error) {
    toast.error('Failed to revoke sessions');
  }
};
```

### Task 4: View Audit Logs (Super Admin)

```jsx
import auditLogger from '../services/auth/auditLogger';

function AuditLogsComponent() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await auditLogger.getAuditLogs({}, 50);
        setLogs(data);
      } catch (error) {
        console.error('Failed to fetch logs');
      }
    };

    fetchLogs();
  }, []);

  return (
    <table>
      {logs.map(log => (
        <tr key={log.id}>
          <td>{log.action}</td>
          <td>{new Date(log.timestamp).toLocaleString()}</td>
          <td>{log.performedBy}</td>
        </tr>
      ))}
    </table>
  );
}
```

---

## Troubleshooting

### Issue: "useAuth must be used within AuthProvider"

**Solution**: Ensure AuthProvider wraps your entire app in App.jsx:

```jsx
<BrowserRouter>
  <AuthProvider>
    <Routes>
      {/* routes */}
    </Routes>
  </AuthProvider>
</BrowserRouter>
```

### Issue: Session keeps expiring

**Solution**: Check AUTH_CONFIG in authConstants.js:

```javascript
export const AUTH_CONFIG = {
  SESSION_EXPIRY_MS: 6 * 60 * 60 * 1000,      // 6 hours
  IDLE_TIMEOUT_MS: 30 * 60 * 1000,            // 30 minutes
  // adjust as needed
};
```

### Issue: Firestore rules rejection

**Solution**: Ensure rules are published and match schema:

1. Check Firestore Console
2. Verify collection names match rules
3. Test rules in simulator
4. Check user document has correct fields

### Issue: Can't login with correct credentials

**Solution**: Debug checklist:

1. Verify Firebase credentials in .env
2. Check user exists in Firestore
3. Verify user.role matches selected role
4. Check account status (not disabled)
5. Check for account lockout
6. Review browser console for errors

---

## Next Steps

### Production Deployment

1. **Enable Firebase App Check**
   - Protects against bot/API abuse
   - Firebase Console → App Check

2. **Set Up Custom Domain**
   - Use custom domain for hosting
   - Improves SEO and security

3. **Enable reCAPTCHA**
   - Add to login form
   - Protects against automated attacks

4. **Regular Security Audits**
   - Review audit logs weekly
   - Check for suspicious activities
   - Monitor failed login attempts

5. **Backup Strategy**
   - Regular Firestore backups
   - Document disaster recovery

### Advanced Features

1. **Two-Factor Authentication (2FA)**
   - TOTP with authenticator app
   - SMS-based verification

2. **Single Sign-On (SSO)**
   - OAuth2 integration
   - Third-party provider support

3. **Device Management**
   - Track trusted devices
   - Device-specific permissions

4. **Real-time Alerts**
   - Suspicious activity detection
   - Anomaly detection

---

## Support & Resources

- **Firebase Documentation**: https://firebase.google.com/docs
- **Firebase Auth**: https://firebase.google.com/docs/auth
- **Firestore Security**: https://firebase.google.com/docs/firestore/security/start
- **JWT Best Practices**: https://tools.ietf.org/html/rfc7519
- **OWASP Guidelines**: https://owasp.org/

---

## Version History

- **v1.0** (Current)
  - Basic role-based authentication
  - Session management
  - Audit logging
  - Firestore security rules

- **v1.1** (Planned)
  - Two-factor authentication
  - Device management
  - OAuth integration


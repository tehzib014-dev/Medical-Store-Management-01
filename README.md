# 💊 MediFlow - Medical Store Management System

MediFlow is a modern, enterprise-grade **Medical Store Management** dashboard and administrative platform. Built with **React 19**, **Vite 8**, **Tailwind CSS**, and **Firebase**, it delivers a secure, role-based system for tracking inventory, managing suppliers, recording billing details, auditing actions, and generating key financial and operational reports.

---

## 🚀 Core Features

### 1. 🔐 Enterprise-Grade Authentication & Session Management
- **Role-Based Access Control (RBAC)**: Custom routing and permissions for **Super Admins**, **Admins**, and **Staff**.
- **Session Lifecycle & Security**: Automatic session expiration (6 hours), idle timeout detection (30 minutes), and silent token refresh.
- **Robust Security Policies**: Rate-limiting on logins (5 attempts per 15 minutes), account lockout (15 minutes), and automatic token blacklisting on logout.

### 2. 📦 Inventory & Operations Management
- **Medicines & Inventory**: Real-time tracking of medicine stocks, batch numbers, expiry dates, and categories.
- **Purchases & Suppliers**: Purchase order logs, distributor/supplier directories, and contract management.
- **Billing & Sales**: Dynamic billing interfaces, automated total calculations, and transaction records.

### 3. 📊 Analytics & Reporting
- **Interactive Dashboards**: Role-specific home screens with real-time key performance indicators (KPIs) and visual data charts.
- **Reporting Engine**: Deep-dive analytics on sales, inventory turns, low-stock warnings, and revenue trends using Recharts.

### 4. 🛡️ Security & Compliance Infrastructure
- **Comprehensive Audit Logs**: Every critical action (login, edits, role updates) is logged in Firestore with IP and device tracking.
- **Strict Firestore Rules**: Data protection at the database level enforcing role permission restrictions.
- **OWASP Compliance**: Secure credential parsing, XSS prevention, and sanitized input validation.

---

## 📁 Project Architecture

The codebase follows a modular, feature-based architecture for high maintainability:

```text
src/
├── components/         # Reusable UI components (Common, Charts, Forms)
├── context/            # AuthContext and state providers
├── features/           # Specific business domains (inventory, billing, etc.)
├── firebase/           # Firebase App initialization and configuration
├── hooks/              # Custom React hooks (useAuth, useSession, etc.)
├── layouts/            # Page layouts (DashboardLayout, AuthLayout)
├── pages/              # Routed pages (Dashboards, Billing, Reports, etc.)
├── routes/             # AppRoutes and ProtectedRoute guards
├── services/           # Backend adapters (Auth, Session, Firestore, Audit Log)
├── styles/             # Tailwind & CSS styling overrides
└── utils/              # Utility helpers (validators, formatters, constants)
```

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [Vite 8](https://vite.dev/)
- **Styling**: [Tailwind CSS v3](https://tailwindcss.com/) + [Lucide React](https://lucide.dev/) (Icons)
- **Database / Auth**: [Firebase v12](https://firebase.google.com/) (Firestore & Firebase Auth)
- **Tables**: [@tanstack/react-table](https://tanstack.com/table)
- **Charts**: [Recharts](https://recharts.org/)
- **Linting**: [ESLint](https://eslint.org/)

---

## 🏁 Getting Started

### 📋 Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm** (v9 or higher)

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd Medical-Store-Management-01
npm install
```

### 2. Environment Configuration
Create a `.env` file in the root directory (based on `.env.example`):
```env
# Firebase Configuration
VITE_FIREBASE_API_KEY="your-api-key-here"
VITE_FIREBASE_AUTH_DOMAIN="your-project-id.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project-id.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-messaging-sender-id"
VITE_FIREBASE_APP_ID="your-app-id"

# Application JWT Secret (used for tokenUtils local validation)
VITE_JWT_SECRET="your-jwt-secret-key-change-in-production"

# Seeding configuration (optional)
ADMIN_EMAIL="admin@emial.com"
ADMIN_PASSWORD="adminpassword"
```

### 3. Deploy Security Rules (Firebase Console)
Before running the application, make sure Firestore Rules are configured. You can find the rules in `firestore.rules`.
Paste the rules into your Firebase Console:
`Firebase Console -> Firestore Database -> Rules` and click **Publish**.

### 4. Seed the Admin User
Initialize the default Admin user account in Firestore:
```bash
npm run db:seed
```
*This command runs the `seed_admin.js` script with the admin credentials set in your `.env` file.*

---

## 🏃 Run Locally

To spin up the local Vite development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

To build the app for production:
```bash
npm run build
```
To preview the production build locally:
```bash
npm run preview
```

---

## 🔑 Role & Permission Matrix

| Feature / Module | Admin / Super Admin | Staff | Unauthenticated |
| :--- | :---: | :---: | :---: |
| **Login / Session Renewal** | Yes | Yes | Yes |
| **View Shared Dashboards** | Yes | Yes | No |
| **Billing / Sales POS** | Yes | Yes | No |
| **Medicines / Inventory View** | Yes | Yes | No |
| **Supplier Directory** | Yes | No (Redirect) | No |
| **Purchases & Expense Logs** | Yes | No (Redirect) | No |
| **Operational & Financial Reports** | Yes | No (Redirect) | No |
| **User/Staff Management** | Yes | No (Redirect) | No |
| **Access System Settings** | Yes | No (Redirect) | No |

---

## 🛡️ Linting & Quality Assurance

To check code quality and look for ESLint errors:
```bash
npm run lint
```

---

## 📄 Documentation Index

For detailed guides, please refer to the following documents in the repository:
1. 🔐 **[AUTHENTICATION_ARCHITECTURE.md](./AUTHENTICATION_ARCHITECTURE.md)**: Details JWT generation, token refresh cycle, role security, and database structures.
2. 📖 **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)**: Coding standards, component structures, layout styling, and state integration.
3. 📦 **[DELIVERY_SUMMARY.md](./DELIVERY_SUMMARY.md)**: Checklist of completed security standards (OWASP), modules, and developer instructions.

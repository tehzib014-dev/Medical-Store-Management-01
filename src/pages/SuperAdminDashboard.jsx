// Super Admin Dashboard Page

import React from 'react';
import { useAuth } from '../hooks/auth/useAuth';
import './RoleDashboards.css';

export const SuperAdminDashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-left">
          <h1>Super Admin Dashboard</h1>
          <p className="welcome-text">Welcome, {user?.name || user?.email}</p>
        </div>
        <div className="header-right">
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="role-badge">
          <span>Super Administrator</span>
        </div>

        <section className="dashboard-section">
          <h2>🔐 System Management</h2>
          <div className="features-grid">
            <div className="feature-card">
              <h3>User Management</h3>
              <p>Create, edit, and manage all users (Super Admin, Admin, Staff)</p>
              <ul>
                <li>Create new administrators</li>
                <li>View all users</li>
                <li>Disable/enable accounts</li>
                <li>Reset passwords</li>
              </ul>
            </div>

            <div className="feature-card">
              <h3>Role & Permissions</h3>
              <p>Define and manage system roles and permissions</p>
              <ul>
                <li>Create custom roles</li>
                <li>Define permissions</li>
                <li>Assign permissions to roles</li>
                <li>View role hierarchy</li>
              </ul>
            </div>

            <div className="feature-card">
              <h3>Session Management</h3>
              <p>Monitor and control active sessions</p>
              <ul>
                <li>View all active sessions</li>
                <li>Force logout users</li>
                <li>Revoke tokens</li>
                <li>Session analytics</li>
              </ul>
            </div>

            <div className="feature-card">
              <h3>Audit Logs</h3>
              <p>Complete system audit trail</p>
              <ul>
                <li>View all actions</li>
                <li>User activity logs</li>
                <li>Login attempts</li>
                <li>System changes</li>
              </ul>
            </div>

            <div className="feature-card">
              <h3>Security Settings</h3>
              <p>Configure system-wide security</p>
              <ul>
                <li>Password policies</li>
                <li>Session timeouts</li>
                <li>Rate limiting</li>
                <li>2FA configuration</li>
              </ul>
            </div>

            <div className="feature-card">
              <h3>System Monitoring</h3>
              <p>Monitor system health and activities</p>
              <ul>
                <li>Failed login attempts</li>
                <li>Suspicious activities</li>
                <li>Device tracking</li>
                <li>Geographic restrictions</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="dashboard-section">
          <h2>📊 All Features</h2>
          <div className="access-table">
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Access</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>All Dashboards</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>User Management</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>Inventory Management</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>Billing & Invoices</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>Purchases</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>Reports & Analytics</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>Audit Logs</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
                <tr>
                  <td>System Settings</td>
                  <td><span className="badge-success">✓ Full Access</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div className="info-box">
          <strong>⚠️ Super Admin Responsibility:</strong>
          <p>You have complete control over the system. All actions are logged and audited. Use these permissions responsibly.</p>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;

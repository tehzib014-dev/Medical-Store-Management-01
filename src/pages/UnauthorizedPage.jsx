// Unauthorized Access Page

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/auth/useAuth';
import { PROTECTED_ROUTES, ROLES } from '../utils/authConstants';
import './UnauthorizedPage.css';

export const UnauthorizedPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleLogout = async () => {
    await logout();
    navigate(PROTECTED_ROUTES.LOGIN);
  };

  const getDashboardRoute = () => {
    if (!user) return PROTECTED_ROUTES.LOGIN;

    const dashboardMap = {
      [ROLES.SUPER_ADMIN]: PROTECTED_ROUTES.SUPER_ADMIN,
      [ROLES.ADMIN]: PROTECTED_ROUTES.ADMIN,
      [ROLES.STAFF]: PROTECTED_ROUTES.STAFF
    };

    return dashboardMap[user.role] || PROTECTED_ROUTES.LOGIN;
  };

  return (
    <div className="unauthorized-container">
      <div className="unauthorized-content">
        <div className="error-icon">
          <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="55" fill="#FEE2E2" stroke="#EF4444" strokeWidth="2" />
            <path d="M60 30V60M60 75V78" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
            <circle cx="60" cy="85" r="2.5" fill="#EF4444" />
          </svg>
        </div>

        <h1>Access Denied</h1>
        <p className="error-code">Error 403</p>

        <div className="error-message">
          <p>
            You don't have permission to access this resource.
          </p>
          {user && (
            <p className="user-info">
              Your current role is: <strong>{user.role}</strong>
            </p>
          )}
        </div>

        <div className="action-buttons">
          <button className="btn btn-primary" onClick={handleGoBack}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Go Back
          </button>

          <button className="btn btn-secondary" onClick={() => navigate(getDashboardRoute())}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3"></polyline>
              <line x1="12" y1="12" x2="20" y2="7.5"></line>
              <line x1="12" y1="12" x2="12" y2="21"></line>
              <line x1="12" y1="12" x2="4" y2="7.5"></line>
            </svg>
            Go to Dashboard
          </button>

          <button className="btn btn-outline" onClick={handleLogout}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            Logout
          </button>
        </div>

        <div className="info-box">
          <h3>What can you do?</h3>
          <ul>
            <li>Contact your administrator to request access</li>
            <li>Check if you're using the correct account</li>
            <li>Try logging in with a different role</li>
            <li>Review your user permissions</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;

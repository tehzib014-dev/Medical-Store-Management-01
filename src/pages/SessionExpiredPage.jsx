// Session Expired Page

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PROTECTED_ROUTES } from '../utils/authConstants';
import './SessionExpiredPage.css';

export const SessionExpiredPage = () => {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);

  // Auto-redirect after 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);

    const redirectTimer = setTimeout(() => {
      navigate(PROTECTED_ROUTES.LOGIN, { replace: true });
    }, 5000);

    return () => {
      clearInterval(timer);
      clearTimeout(redirectTimer);
    };
  }, [navigate]);

  const handleLoginNow = () => {
    navigate(PROTECTED_ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="session-expired-container">
      <div className="session-expired-content">
        <div className="icon-wrapper">
          <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="55" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="60" cy="60" r="45" fill="none" stroke="#F59E0B" strokeWidth="2" />
            <path d="M60 35V60L75 75" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h1>Session Expired</h1>
        <p className="subtitle">Your session has ended due to inactivity</p>

        <div className="session-info">
          <p>For security reasons, we automatically log out inactive sessions after 6 hours of use or 30 minutes of inactivity.</p>
          <p>Your previous work has been saved and you can continue from where you left off after logging in again.</p>
        </div>

        <div className="countdown-wrapper">
          <p>Redirecting to login in <strong>{countdown}</strong> seconds...</p>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(5 - countdown) * 20}%` }}></div>
          </div>
        </div>

        <button className="login-button" onClick={handleLoginNow}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Login Now
        </button>

        <div className="security-note">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <p>Your account is secure. This is a standard security measure.</p>
        </div>
      </div>
    </div>
  );
};

export default SessionExpiredPage;

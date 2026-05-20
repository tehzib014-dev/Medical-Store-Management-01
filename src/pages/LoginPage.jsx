// Modern Secure Login Page
// Enterprise-level login with role selection

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/auth/useAuth';
import { ROLES, PROTECTED_ROUTES, ERROR_CODES } from '../utils/authConstants';
import { validateLoginCredentials } from '../utils/validators/inputValidators';
import './LoginPage.css';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, error: authError } = useAuth();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [sessionMessage, setSessionMessage] = useState('');

  // Check if redirecting from session expiry
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'session_expired') {
      setSessionMessage('Your session has expired. Please log in again.');
    }
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(PROTECTED_ROUTES.SUPER_ADMIN);
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear field error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    try {
      // Validate form
      const validation = validateLoginCredentials(
        formData.email,
        formData.password,
        formData.role
      );

      if (!validation.isValid) {
        setErrors(validation.errors);
        setLoading(false);
        return;
      }

      // Attempt login
      const result = await login(formData.email, formData.password, formData.role);

      if (result.success) {
        // Clear form
        setFormData({ email: '', password: '', role: '' });

        // Redirect to role-specific dashboard
        const dashboardMap = {
          [ROLES.SUPER_ADMIN]: PROTECTED_ROUTES.SUPER_ADMIN,
          [ROLES.ADMIN]: PROTECTED_ROUTES.ADMIN,
          [ROLES.STAFF]: PROTECTED_ROUTES.STAFF
        };

        const destination = dashboardMap[result.user.role] || PROTECTED_ROUTES.SUPER_ADMIN;
        navigate(destination);
      }
    } catch (error) {
      const errorCode = error.code;

      switch (errorCode) {
        case ERROR_CODES.INVALID_CREDENTIALS:
        case ERROR_CODES.USER_NOT_FOUND:
          setErrors({
            submit: 'Invalid email or password'
          });
          break;

        case ERROR_CODES.ACCOUNT_DISABLED:
          setErrors({
            submit: 'This account has been disabled. Contact your administrator.'
          });
          break;

        case ERROR_CODES.ACCOUNT_LOCKED:
          setErrors({
            submit: 'Account temporarily locked due to failed login attempts. Please try again later.'
          });
          break;

        case ERROR_CODES.ROLE_MISMATCH:
          setErrors({
            role: 'The selected role does not match your account. Please select the correct role.'
          });
          break;

        case ERROR_CODES.RATE_LIMIT_EXCEEDED:
          setErrors({
            submit: 'Too many login attempts. Please try again later.'
          });
          break;

        default:
          setErrors({
            submit: error.message || 'Login failed. Please try again.'
          });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-background" />

      <div className="login-content">
        <div className="login-card">
          {/* Header */}
          <div className="login-header">
            <div className="logo">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="48" height="48" rx="12" fill="#3B82F6" />
                <path d="M16 20C16 18.3431 17.3431 17 19 17H29C30.6569 17 32 18.3431 32 20V28C32 29.6569 30.6569 31 29 31H19C17.3431 31 16 29.6569 16 28V20Z" stroke="white" strokeWidth="2" />
                <circle cx="24" cy="28" r="2" fill="white" />
              </svg>
              <h1>Medical Store</h1>
            </div>
            <p className="subtitle">Secure Management System</p>
          </div>

          {/* Session Message */}
          {sessionMessage && (
            <div className="alert alert-warning">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.05h16.94a2 2 0 0 0 1.71-3.05l-8.47-14.14a2 2 0 0 0-3.41 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              {sessionMessage}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {/* Email Field */}
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrapper">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your@email.com"
                  disabled={loading}
                  autoFocus
                />
              </div>
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            {/* Role Selection */}
            <div className="form-group">
              <label htmlFor="role">Login As</label>
              <div className="input-wrapper">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="8" r="4"></circle>
                  <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"></path>
                </svg>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  disabled={loading}
                >
                  <option value="">Select your role...</option>
                  <option value={ROLES.SUPER_ADMIN}>Super Admin</option>
                  <option value={ROLES.ADMIN}>Admin</option>
                  <option value={ROLES.STAFF}>Staff</option>
                </select>
              </div>
              {errors.role && <span className="field-error">{errors.role}</span>}
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            {/* Submit Error */}
            {errors.submit && (
              <div className="alert alert-error">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                {errors.submit}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="login-button"
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="login-footer">
            <p>Secure enterprise-level authentication</p>
            <div className="security-badges">
              <span title="HTTPS Encrypted">🔒 Secure</span>
              <span title="Role-Based Access Control">👥 RBAC</span>
              <span title="Audit Logging">📋 Logged</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

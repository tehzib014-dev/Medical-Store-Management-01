// Protected Route Component
// Protects routes based on role and permissions

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/auth/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { ROLES, PROTECTED_ROUTES } from '../utils/authConstants';

/**
 * ProtectedRoute Component
 * @param {Component} Component - Component to render if authorized
 * @param {string|Array} requiredRole - Required role(s)
 * @param {string|Array} requiredPermission - Required permission(s)
 * @param {string} fallbackRoute - Route to redirect if unauthorized
 */
export const ProtectedRoute = ({
  Component,
  requiredRole = null,
  requiredPermission = null,
  fallbackRoute = PROTECTED_ROUTES.UNAUTHORIZED
}) => {
  const { user, loading, isAuthenticated, hasRole, hasPermission } = useAuth();

  // Loading state
  if (loading) {
    return <LoadingSpinner />;
  }

  // Not authenticated - redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to={PROTECTED_ROUTES.LOGIN} replace />;
  }

  // Check role requirement
  if (requiredRole) {
    const hasRequiredRole = hasRole(requiredRole);
    if (!hasRequiredRole) {
      return <Navigate to={fallbackRoute} replace />;
    }
  }

  // Check permission requirement
  if (requiredPermission) {
    const permissions = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
    const hasRequiredPermission = permissions.some(perm => hasPermission(perm));
    if (!hasRequiredPermission) {
      return <Navigate to={fallbackRoute} replace />;
    }
  }

  // User is authorized - render component
  return <Component />;
};

/**
 * RoleProtectedRoute - Protects route for specific role
 */
export const RoleProtectedRoute = ({
  Component,
  allowedRoles,
  fallbackRoute = PROTECTED_ROUTES.UNAUTHORIZED
}) => {
  return (
    <ProtectedRoute
      Component={Component}
      requiredRole={allowedRoles}
      fallbackRoute={fallbackRoute}
    />
  );
};

/**
 * AdminRoute - Protects routes for admin and above
 */
export const AdminRoute = ({ Component, fallbackRoute = PROTECTED_ROUTES.UNAUTHORIZED }) => {
  return (
    <ProtectedRoute
      Component={Component}
      requiredRole={[ROLES.SUPER_ADMIN, ROLES.ADMIN]}
      fallbackRoute={fallbackRoute}
    />
  );
};

/**
 * SuperAdminRoute - Protects routes for super admin only
 */
export const SuperAdminRoute = ({ Component, fallbackRoute = PROTECTED_ROUTES.UNAUTHORIZED }) => {
  return (
    <ProtectedRoute
      Component={Component}
      requiredRole={ROLES.SUPER_ADMIN}
      fallbackRoute={fallbackRoute}
    />
  );
};

/**
 * StaffRoute - Protects routes for staff and above
 */
export const StaffRoute = ({ Component, fallbackRoute = PROTECTED_ROUTES.UNAUTHORIZED }) => {
  return (
    <ProtectedRoute
      Component={Component}
      requiredRole={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.STAFF]}
      fallbackRoute={fallbackRoute}
    />
  );
};

/**
 * PublicRoute - Accessible to all, but redirects to dashboard if already logged in
 */
export const PublicRoute = ({ Component, redirectTo = PROTECTED_ROUTES.SUPER_ADMIN }) => {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  // If already authenticated, redirect to appropriate dashboard
  if (isAuthenticated && user) {
    const dashboardMap = {
      [ROLES.SUPER_ADMIN]: PROTECTED_ROUTES.SUPER_ADMIN,
      [ROLES.ADMIN]: PROTECTED_ROUTES.ADMIN,
      [ROLES.STAFF]: PROTECTED_ROUTES.STAFF
    };

    const userDashboard = dashboardMap[user.role] || redirectTo;
    return <Navigate to={userDashboard} replace />;
  }

  return <Component />;
};

export default ProtectedRoute;

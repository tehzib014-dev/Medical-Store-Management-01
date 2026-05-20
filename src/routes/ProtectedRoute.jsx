import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, hasRole, userProfile, profileLoading } = useAuth();

  if (!isAuthenticated) {
    // Redirect to login if not authenticated
    return <Navigate to="/login" replace />;
  }

  // If authenticated but the user profile is currently loading or hasn't settled yet, show spinner
  if (profileLoading || !userProfile) {
    return <LoadingSpinner />;
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    // Redirect to unauthorized page if user doesn't have required role
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  return <ProtectedRoute allowedRoles={['admin']} />;
}

export function StaffRoute() {
  return <ProtectedRoute allowedRoles={['staff']} />;
}


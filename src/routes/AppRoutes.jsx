import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute, { AdminRoute, StaffRoute } from './ProtectedRoute';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';

// Asynchronous Pages (Code Splitting)
const AdminDashboard = lazy(() => import('../pages/AdminDashboard'));
const StaffDashboard = lazy(() => import('../pages/StaffDashboard'));
const Login = lazy(() => import('../pages/Login'));
const Unauthorized = lazy(() => import('../pages/Unauthorized'));
const Medicines = lazy(() => import('../pages/Medicines'));
const Billing = lazy(() => import('../pages/Billing'));
const Sales = lazy(() => import('../pages/Sales'));
const Reports = lazy(() => import('../pages/Reports'));
const Suppliers = lazy(() => import('../pages/Suppliers'));
const Purchases = lazy(() => import('../pages/Purchases'));
const Settings = lazy(() => import('../pages/Settings'));

// Dynamic index redirection based on user role
function IndexRedirect() {
  const { isAuthenticated, userProfile, profileLoading } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (profileLoading || !userProfile) {
    return <LoadingSpinner />;
  }

  if (userProfile.role === 'admin') {
    return <Navigate to="/admin-dashboard" replace />;
  }

  return <Navigate to="/staff-dashboard" replace />;
}

// Placeholder pages for routes
const PlaceholderPage = ({ title }) => (
  <div className="card p-8 flex items-center justify-center min-h-[400px]">
    <h1 className="text-2xl text-slate-400 font-medium">{title} Page Coming Soon</h1>
  </div>
);

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
        
        {/* Protected Routes (Accessible by Admin and Staff) */}
        <Route element={<ProtectedRoute allowedRoles={['admin', 'staff']} />}>
          <Route element={<DashboardLayout />}>
            {/* Dynamic Redirect Route */}
            <Route path="/" element={<IndexRedirect />} />
            
            {/* Shared Staff Access Features */}
            <Route path="/billing" element={<Billing />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/sales" element={<Sales />} />
            
            {/* Staff Only Dashboard */}
            <Route element={<StaffRoute />}>
              <Route path="/staff-dashboard" element={<StaffDashboard />} />
            </Route>

            {/* Admin Restricted Routes */}
            <Route element={<AdminRoute />}>
              <Route path="/admin-dashboard" element={<AdminDashboard />} />
              <Route path="/purchases" element={<Purchases />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/staff-management" element={<PlaceholderPage title="Staff Management (Admin Only)" />} />
            </Route>
          </Route>
        </Route>

        {/* Catch-all Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}


import React from 'react';
import { ShieldAlert, LogOut, LayoutDashboard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Unauthorized() {
  const navigate = useNavigate();
  const { userProfile, logout } = useAuth();
  const toast = useToast();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully.");
      navigate('/login');
    } catch (err) {
      toast.error("Failed to sign out.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-dark-bg p-4 transition-colors duration-200">
      <div className="max-w-md w-full text-center space-y-6 card p-8 shadow-2xl shadow-slate-900/10">
        <div className="mx-auto h-20 w-20 bg-rose-50 dark:bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center">
          <ShieldAlert className="h-10 w-10 animate-bounce" />
        </div>
        
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Access Denied
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            You do not have the required permissions to view this secure page.
          </p>
        </div>

        {/* Diagnostical Profile Box */}
        <div className="bg-slate-50 dark:bg-dark-bg p-4 rounded-xl border border-slate-100 dark:border-dark-border/40 text-xs text-left space-y-1.5 font-medium text-slate-600 dark:text-slate-400">
          <div className="flex justify-between">
            <span>Logged in as:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{userProfile?.email || 'Unknown User'}</span>
          </div>
          <div className="flex justify-between">
            <span>Active Role:</span>
            <span className="font-bold text-rose-500 uppercase tracking-wide">{userProfile?.role || 'Guest (No Profile Found)'}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={() => navigate('/')}
            className="flex-1 btn-primary flex justify-center items-center gap-2 py-3 text-xs font-bold shadow-lg shadow-primary-500/20"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </button>
          
          <button
            onClick={handleLogout}
            className="flex-1 border border-slate-200 dark:border-dark-border hover:bg-slate-50 dark:hover:bg-dark-border/40 text-slate-700 dark:text-slate-300 flex justify-center items-center gap-2 py-3 rounded-xl text-xs font-bold transition-all"
          >
            <LogOut className="w-4 h-4 text-rose-500" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

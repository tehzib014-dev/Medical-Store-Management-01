import React from 'react';

export default function LoadingSpinner() {
  return (
    <div className="fixed inset-0 bg-slate-900/40 dark:bg-dark-bg/60 backdrop-blur-md z-[99999] flex flex-col items-center justify-center space-y-4">
      {/* Dynamic spinner ring */}
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-dark-border"></div>
        <div className="absolute inset-0 rounded-full border-4 border-t-primary-500 animate-spin"></div>
      </div>
      <div className="text-center">
        <h3 className="text-sm font-bold text-slate-800 dark:text-white tracking-wide">Loading System Modules</h3>
        <p className="text-xs text-slate-405 dark:text-slate-400 mt-1">Acquiring secure server connection...</p>
      </div>
    </div>
  );
}

import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertOctagon, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type, duration }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const toast = useMemo(() => ({
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
    warn: (msg, dur) => addToast(msg, 'warning', dur)
  }), [addToast]);

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />;
      case 'error':
        return <AlertOctagon className="w-5 h-5 text-rose-500 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-blue-500 shrink-0" />;
    }
  };

  const getBgColor = (type) => {
    switch (type) {
      case 'success':
        return 'border-emerald-100 dark:border-emerald-950/20 bg-white dark:bg-dark-card shadow-lg shadow-emerald-500/5';
      case 'error':
        return 'border-rose-100 dark:border-rose-950/20 bg-white dark:bg-dark-card shadow-lg shadow-rose-500/5';
      case 'warning':
        return 'border-amber-100 dark:border-amber-950/20 bg-white dark:bg-dark-card shadow-lg shadow-amber-500/5';
      default:
        return 'border-blue-100 dark:border-blue-950/20 bg-white dark:bg-dark-card shadow-lg shadow-blue-500/5';
    }
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast container overlay */}
      <div className="fixed top-4 right-4 z-[9999] max-w-sm w-full space-y-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border border-slate-100 dark:border-dark-border text-slate-800 dark:text-slate-200 transition-all duration-300 animate-slide-in ${getBgColor(t.type)}`}
          >
            {getIcon(t.type)}
            <div className="flex-1 text-xs font-semibold leading-relaxed">
              {t.message}
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="text-slate-400 hover:text-slate-650 dark:hover:text-slate-300 p-0.5 rounded-lg shrink-0 hover:bg-slate-50 dark:hover:bg-dark-border transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

import React, { Component } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught unhandled runtime exception:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-dark-bg/60 backdrop-blur-md z-[99999] flex flex-col items-center justify-center p-4">
          <div className="bg-white dark:bg-dark-card border border-slate-100 dark:border-dark-border p-8 rounded-2xl max-w-md w-full text-center space-y-5 shadow-2xl shadow-slate-900/20">
            <div className="mx-auto w-14 h-14 bg-rose-50 dark:bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500">
              <ShieldAlert className="w-7 h-7" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-black text-slate-800 dark:text-white">Something went wrong</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                The application encountered an unexpected runtime exception. Don't worry, your database changes are safe.
              </p>
            </div>

            {this.state.error && (
              <div className="bg-slate-50 dark:bg-dark-bg p-3 rounded-lg border border-slate-100 dark:border-dark-border/40 text-[10px] font-mono text-rose-600 dark:text-rose-400 text-left max-h-[100px] overflow-y-auto leading-normal">
                {this.state.error.toString()}
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="w-full btn-primary py-3 text-xs font-bold flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reset & Return Home</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

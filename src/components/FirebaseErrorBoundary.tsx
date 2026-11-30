import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something went wrong while syncing data.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error;
      }
    } catch {
      if (error.message) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6 py-16 text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
        <div className="w-full max-w-md rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] bg-white p-8 text-center shadow-sm dark:border-[#1F2937] dark:bg-[#111827]">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#DC2626]/30 bg-[#FEF2F2] text-[#DC2626] dark:border-[#DC2626]/40 dark:bg-[#450A0A]/40 dark:text-[#F87171]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-bold tracking-tight">
            Unable to complete request
          </h1>
          <p className="mt-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-[var(--ap-radius-md,8px)] bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#115E59] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reload
          </button>
        </div>
      </div>
    );
  }
}

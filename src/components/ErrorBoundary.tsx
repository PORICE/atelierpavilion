import React, { Component, ReactNode } from 'react';

interface Props {
 children: ReactNode;
}

interface State {
 hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
 state: State = { hasError: false };

 static getDerivedStateFromError(): State {
 return { hasError: true };
 }

 componentDidCatch(error: Error, info: React.ErrorInfo) {
 console.error('ErrorBoundary caught:', error, info);
 }

 render() {
 if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] dark:bg-[#090D16] px-6 text-center">
          <div className="rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-8 max-w-md shadow-sm">
            <h1 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#475569] dark:text-[#94A3B8]">
              Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      );
 }
 return this.props.children;
 }
}

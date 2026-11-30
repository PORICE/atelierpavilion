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
        <div className="flex min-h-screen items-center justify-center bg-[#F3F0EA] dark:bg-[#111318] px-6 text-center">
          <div className="rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-8 shadow-[0_2px_8px_rgba(0,0,0,0.08)] max-w-md">
            <h1 className="text-2xl font-bold text-[#20232B] dark:text-[#F4F5F7]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
              An unexpected error occurred. Please reload the page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#3157E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2545C7] cursor-pointer shadow-[0_2px_8px_rgba(49,87,232,0.24)]"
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
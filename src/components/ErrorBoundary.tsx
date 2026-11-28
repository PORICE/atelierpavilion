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
 <div className="flex min-h-screen items-center justify-center bg-[#F6F2EC] dark:bg-[#26231F] px-6 text-center dark:bg-[#161412]">
 <div>
 <h1 className="font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Something went wrong
 </h1>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 An unexpected error occurred. Please reload the page.
 </p>
 <button
 type="button"
 onClick={() => window.location.reload()}
 className="mt-5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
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
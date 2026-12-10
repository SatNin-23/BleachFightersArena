import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#06091a] p-6 text-[#f0f4ff]">
          <div className="sf2-panel max-w-md p-6 text-center">
            <h2 className="sf2-title-text mb-2 text-base font-bold text-[#ffe135]">
              ARENA CONNECTION INTERRUPTED
            </h2>
            <p className="mb-4 text-xs text-[#b8cdf8]">
              Something went wrong while loading this screen. Reload to return to the arena.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cursor-pointer border-2 border-[#ffe135] bg-[#1634a6] px-5 py-2 text-xs font-bold text-[#ffe866] hover:bg-[#2348cc] hover:text-white"
            >
              RELOAD ARENA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

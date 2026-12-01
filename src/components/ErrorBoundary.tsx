import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level route ErrorBoundary so transient DOM/render errors never leave a blank screen.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Application ErrorBoundary caught an error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#f8f8f6] text-[#111] px-6 text-center gap-4">
          <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight">
            Something went wrong
          </h1>
          <p className="text-sm text-black/65 max-w-md">
            The view hit an unexpected rendering error. Reload to restore the page cleanly.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-mono font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4DFD5] rounded-md p-6 text-center space-y-4">
            <h1 className="font-heading text-2xl font-bold text-[#1C2420]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#525E57]">
              We encountered a temporary issue loading this view. Please refresh the page to
              continue browsing Ilm Book Store.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

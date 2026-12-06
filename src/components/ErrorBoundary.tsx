import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#100C18] p-5 text-[#FFF6E4]">
          <div className="w-full max-w-md rounded-2xl border-2 border-[#CFA046] bg-[#1A130D] p-6 text-center shadow-2xl">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#F6DC92]" />
            <h1
              className="mt-3 text-xl font-black text-[#F6DC92]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Something Went Off Key
            </h1>
            <p className="mt-2 text-xs text-[#FFF6E4]/80 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#CFA046] bg-[#2D1F11] text-sm font-extrabold text-[#F6DC92] hover:bg-[#3E2C19] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reload The Top of the Slide</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

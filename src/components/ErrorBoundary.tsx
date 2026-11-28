import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught ZAKER UI Error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#071426] text-white flex items-center justify-center p-6">
          <div className="glass-card max-w-md w-full rounded-3xl p-7 text-center space-y-4">
            <h1 className="text-xl font-bold text-[#49C5FF]">ZAKER</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              حدث خطأ غير متوقع أثناء تشغيل التطبيق. يمكنك إعادة المحاولة لتحديث الواجهة بأمان.
            </p>
            <p className="text-xs text-rose-300 break-words bg-rose-500/10 rounded-xl p-3 border border-rose-400/20">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary-glow w-full py-3 px-5 rounded-2xl font-semibold text-sm cursor-pointer"
            >
              إعادة تحميل التطبيق / Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

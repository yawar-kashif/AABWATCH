import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#040914] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl aab-surface p-7 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-rose-400" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl font-semibold text-white">
                Something went wrong
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">{this.state.message}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg aab-btn-primary text-sm"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

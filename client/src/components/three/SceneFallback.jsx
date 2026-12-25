import { Component } from 'react';

export class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

export function WaterSphereFallback({ className = '' }) {
  return (
    <div
      className={`relative flex items-center justify-center w-full h-full select-none ${className}`}
      aria-hidden="true"
    >
      <div className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-gradient-to-br from-cyan-300/35 via-sky-500/25 to-blue-950/80 border border-cyan-300/35 shadow-[0_0_90px_-10px_rgba(34,211,238,0.45),inset_0_0_50px_rgba(56,189,248,0.3)]">
        <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-blue-950/90 via-cyan-500/20 to-white/30 blur-[1px]" />
        <div className="absolute inset-8 rounded-full border border-cyan-200/25 rotate-12" />
        <div className="absolute -inset-5 rounded-full border border-sky-400/20 -rotate-12" />
      </div>
    </div>
  );
}

export function AiOrbFallback({ size = 32, active = false }) {
  return (
    <span
      className={`inline-block rounded-full bg-gradient-to-br from-cyan-200 via-cyan-400 to-blue-700 border border-cyan-200/50 transition-transform duration-300 ${
        active ? 'scale-105 shadow-[0_0_16px_rgba(34,211,238,0.75)]' : 'shadow-[0_0_10px_rgba(34,211,238,0.4)]'
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

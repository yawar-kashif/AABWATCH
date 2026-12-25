import { Droplets } from 'lucide-react';

export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group ${className}`}>
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400/20 to-sky-500/10 border border-cyan-400/30 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16)] transition-transform duration-200 group-hover:scale-105">
        <Droplets className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
      </span>
      <span className="font-display font-bold tracking-[-0.03em] text-[17px] text-white">
        AAB<span className="text-cyan-400">WATCH</span>
      </span>
    </span>
  );
}

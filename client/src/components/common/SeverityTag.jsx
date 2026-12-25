import { SEVERITY_COLORS, SEVERITY_TEXT_CLASSES } from '../../config/constants.js';

export default function SeverityTag({ severity }) {
  const color = SEVERITY_COLORS[severity] || '#94a3b8';
  const textClass = SEVERITY_TEXT_CLASSES[severity] || 'text-slate-300';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${textClass}`}>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}66` }}
        aria-hidden="true"
      />
      {severity}
    </span>
  );
}

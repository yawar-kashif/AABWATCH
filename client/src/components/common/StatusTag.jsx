import { STATUS_TEXT_CLASSES } from '../../config/constants.js';

export default function StatusTag({ status }) {
  const textClass = STATUS_TEXT_CLASSES[status] || 'text-slate-300';

  return (
    <span className={`text-xs font-medium tracking-[0.01em] whitespace-nowrap ${textClass}`}>
      {status}
    </span>
  );
}

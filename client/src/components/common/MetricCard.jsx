import SpotlightCard from '../reactbits/SpotlightCard.jsx';
import CountUp from '../reactbits/CountUp.jsx';

export default function MetricCard({ label, value, detail, tone = 'default' }) {
  const valueTone =
    tone === 'critical'
      ? 'text-red-400'
      : tone === 'cyan'
      ? 'text-cyan-300'
      : tone === 'emerald'
      ? 'text-emerald-400'
      : tone === 'amber'
      ? 'text-amber-300'
      : 'text-white';

  const topGlow =
    tone === 'critical'
      ? 'from-red-500/30 via-red-500/5 to-transparent'
      : tone === 'cyan'
      ? 'from-cyan-400/30 via-cyan-400/5 to-transparent'
      : tone === 'emerald'
      ? 'from-emerald-400/30 via-emerald-400/5 to-transparent'
      : tone === 'amber'
      ? 'from-amber-400/30 via-amber-400/5 to-transparent'
      : 'from-slate-300/20 via-transparent to-transparent';

  const spotColor =
    tone === 'critical'
      ? 'rgba(239, 68, 68, 0.14)'
      : tone === 'emerald'
      ? 'rgba(52, 211, 153, 0.14)'
      : tone === 'amber'
      ? 'rgba(251, 191, 36, 0.14)'
      : 'rgba(34, 211, 238, 0.14)';

  const renderAnimatedValue = () => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return <CountUp value={value} />;
    }
    if (typeof value === 'string') {
      const match = value.match(/^(\d+)(%|\s*\/\s*\d+)$/);
      if (match) {
        return <CountUp value={Number(match[1])} suffix={match[2]} />;
      }
    }
    return value;
  };

  return (
    <SpotlightCard
      glare
      spotlightColor={spotColor}
      className="p-5 rounded-2xl aab-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/25"
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${topGlow}`}
        aria-hidden="true"
      />
      <p className="text-xs font-medium text-slate-400 tracking-wide">{label}</p>
      <p className={`font-display text-3xl sm:text-[34px] font-semibold tracking-tight mt-2.5 leading-none tabular-nums ${valueTone}`}>
        {renderAnimatedValue()}
      </p>
      {detail ? <p className="text-xs text-slate-500 mt-2.5 leading-snug">{detail}</p> : null}
    </SpotlightCard>
  );
}

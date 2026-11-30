import { useTranslation } from 'react-i18next';
import { line, scaleLinear } from 'd3';
import { useTheme } from '../../context/ThemeContext.jsx';
import { activationCurve, activate, ACTIVATION_NAMES } from '../../services/mlp.js';
import { palette } from './colors.js';

const W = 380;
const H = 240;
const OTHER_COLORS = { relu: '#f59e0b', gelu: '#8b5cf6', silu: '#10b981', tanh: '#ec4899' };

/** Activation function curve with the current hidden neurons' pre-activations plotted on it. */
export default function ActivationChart({ activation, preValues = [], compare = true }) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const p = palette(isDark);
  const sx = scaleLinear().domain([-4, 4]).range([28, W - 10]);
  const sy = scaleLinear().domain([-1.5, 4]).range([H - 22, 10]);
  const path = (name) =>
    line()
      .x((d) => sx(d.x))
      .y((d) => sy(Math.max(-1.5, Math.min(4, d.y))))(activationCurve(name));

  return (
    <figure className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t('ffn.activationChartAria', { name: activation.toUpperCase() })}>
        {[-4, -2, 0, 2, 4].map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} x2={sx(v)} y1={10} y2={H - 22} stroke={p.line} strokeOpacity={v === 0 ? 1 : 0.5} />
            <text x={sx(v)} y={H - 8} fontSize="9" textAnchor="middle" fill={p.muted}>
              {v}
            </text>
          </g>
        ))}
        {[0, 2, 4].map((v) => (
          <g key={`y${v}`}>
            <line x1={28} x2={W - 10} y1={sy(v)} y2={sy(v)} stroke={p.line} strokeOpacity={v === 0 ? 1 : 0.5} />
            <text x={22} y={sy(v) + 3} fontSize="9" textAnchor="end" fill={p.muted}>
              {v}
            </text>
          </g>
        ))}
        {compare &&
          ACTIVATION_NAMES.filter((n) => n !== activation).map((n) => (
            <path key={n} d={path(n)} fill="none" stroke={OTHER_COLORS[n]} strokeWidth={1.2} strokeOpacity={0.35} strokeDasharray="4 3" />
          ))}
        <path d={path(activation)} fill="none" stroke={OTHER_COLORS[activation]} strokeWidth={3} />
        {preValues.map((x, i) => {
          const cx = Math.max(-4, Math.min(4, x));
          return <circle key={i} cx={sx(cx)} cy={sy(Math.max(-1.5, Math.min(4, activate(activation, cx))))} r={3.5} fill={p.ink} fillOpacity={0.7} />;
        })}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
        {ACTIVATION_NAMES.map((n) => (
          <span key={n} className="flex items-center gap-1">
            <span className="h-0.5 w-4 rounded" style={{ background: OTHER_COLORS[n], opacity: n === activation ? 1 : 0.5 }} />
            <span className={n === activation ? 'font-semibold text-ink' : ''}>{n.toUpperCase()}</span>
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-ink/70" /> {t('ffn.neuronDots')}
        </span>
      </figcaption>
    </figure>
  );
}

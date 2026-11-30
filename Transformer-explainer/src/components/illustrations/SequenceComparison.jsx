import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { palette } from '../viz/colors.js';

const WORDS = ['The', 'cat', 'that', 'I', 'saw', 'was', 'tired'];
const W = 640;
const ROW_H = 124;

/**
 * RNN vs LSTM vs Transformer. Recurrent models read one word per step and their memory of early words
 * fades (RNN fast, LSTM slower thanks to its cell state). The Transformer reads every word in one
 * parallel step and links any two words directly with attention.
 */
export default function SequenceComparison() {
  const { t } = useTranslation();
  const { isDark, motionEnabled } = useTheme();
  const p = palette(isDark);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const n = WORDS.length;

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => setStep((s) => (s + 1 >= n ? (setPlaying(false), s) : s + 1)), motionEnabled ? 900 : 400);
    return () => clearInterval(id);
  }, [playing, n, motionEnabled]);

  const xs = WORDS.map((_, i) => 70 + i * ((W - 110) / (n - 1)));
  const rows = [
    { key: 'rnn', decay: 0.55, color: '#f59e0b' },
    { key: 'lstm', decay: 0.85, color: '#10b981' },
    { key: 'transformer', decay: 1, color: '#8b5cf6' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => (step >= n - 1 ? (setStep(0), setPlaying(true)) : setPlaying((x) => !x))}>
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {playing ? t('common.pause') : t('common.play')}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setStep((s) => Math.min(n - 1, s + 1))} disabled={step >= n - 1}>
          <StepForward size={16} aria-hidden="true" />
          {t('common.step')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => { setPlaying(false); setStep(0); }}>
          <RotateCcw size={16} aria-hidden="true" />
          {t('common.reset')}
        </button>
        <span className="mono ml-auto text-sm text-muted" aria-live="polite">
          {t('intro.compare.stepOf', { step: step + 1, total: n })}
        </span>
      </div>

      <div className="diagram-scroll rounded-xl border border-line bg-surface-2/40">
        <svg viewBox={`0 0 ${W} ${ROW_H * 3 + 10}`} width="100%" style={{ '--diagram-min': '560px' }} role="img" aria-label={t('intro.compare.aria')}>
          {rows.map((row, r) => {
            const y0 = r * ROW_H + 12;
            const wordY = y0 + 84;
            const isT = row.key === 'transformer';
            return (
              <g key={row.key}>
                <text x={10} y={y0 + 14} fontSize="13" fontWeight="700" fill={row.color}>
                  {t(`intro.compare.${row.key}`)}
                </text>
                <text x={W - 10} y={y0 + 14} fontSize="11" textAnchor="end" fill={p.muted}>
                  {isT ? t('intro.compare.parallelNote') : t('intro.compare.sequentialNote', { step: step + 1 })}
                </text>
                {row.key === 'lstm' && <line x1={xs[0] - 20} x2={xs[Math.max(step, 0)] + 20} y1={y0 + 34} y2={y0 + 34} stroke={row.color} strokeWidth={3} strokeOpacity={0.5} strokeDasharray="8 4" className={motionEnabled ? 'flow-dash' : ''} />}
                {row.key === 'lstm' && (
                  <text x={xs[0] - 20} y={y0 + 28} fontSize="9" fill={row.color}>
                    {t('intro.compare.cellState')}
                  </text>
                )}
                {WORDS.map((word, i) => {
                  const processed = isT || i <= step;
                  const current = !isT && i === step;
                  const memory = isT ? 1 : i <= step ? Math.pow(row.decay, step - i) : 0;
                  return (
                    <g key={word}>
                      {/* Recurrent arrow from previous hidden state */}
                      {!isT && i > 0 && i <= step && <path d={`M${xs[i - 1] + 18} ${y0 + 56} H${xs[i] - 18}`} stroke={row.color} strokeWidth={2} markerEnd="" />}
                      {/* Hidden state / memory bar: how much of word i still influences the current step */}
                      <rect x={xs[i] - 16} y={y0 + 46} width={32} height={20} rx={6} fill={processed ? row.color : 'transparent'} fillOpacity={processed ? 0.15 + memory * 0.65 : 0} stroke={current ? p.ink : row.color} strokeOpacity={processed ? 1 : 0.3} strokeWidth={current ? 2 : 1} style={{ transition: 'fill-opacity 400ms' }} />
                      <text x={xs[i]} y={y0 + 60} fontSize="9" textAnchor="middle" fill={p.ink} className="mono">
                        {processed ? `${Math.round(memory * 100)}%` : ''}
                      </text>
                      <text x={xs[i]} y={wordY + 14} fontSize="12" textAnchor="middle" fontWeight={current ? 700 : 500} fill={processed ? p.ink : p.muted}>
                        {word}
                      </text>
                      <line x1={xs[i]} x2={xs[i]} y1={wordY} y2={y0 + 68} stroke={processed ? row.color : p.line} strokeWidth={1.5} />
                    </g>
                  );
                })}
                {isT &&
                  [[6, 1], [6, 5], [4, 3], [2, 1], [5, 1]].map(([a, b]) => (
                    <path key={`${a}${b}`} d={`M${xs[a]} ${y0 + 44} Q${(xs[a] + xs[b]) / 2} ${y0 + 8 - (a - b) * 2} ${xs[b]} ${y0 + 44}`} fill="none" stroke={row.color} strokeWidth={a === 6 && b === 1 ? 3 : 1.5} strokeOpacity={a === 6 && b === 1 ? 0.9 : 0.4} />
                  ))}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs leading-relaxed text-muted">{t('intro.compare.caption')}</p>
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext.jsx';
import { heatColor, heatTextColor, palette } from './viz/colors.js';
import { explainRelation } from './viz/explain.js';

/**
 * Attention matrix: row = query token (who is looking), column = key token (who is looked at).
 * Hover/focus shows source, target, weight and an explanation; click highlights the connection.
 * Keyboard: Tab to the grid, arrow keys to move, Enter to select.
 */
export default function AttentionHeatmap({
  tokens,
  weights,
  color,
  pattern,
  causal = true,
  selectedRow = null,
  highlight = null,
  onCellClick,
  compact = false,
  showValues = false,
  title,
  maxCell = 34,
}) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const p = palette(isDark);
  const [hover, setHover] = useState(null);
  const [focusCell, setFocusCell] = useState(null);
  const wrapRef = useRef(null);
  const n = tokens.length;

  const labels = useMemo(() => tokens.map((tok) => (tok.text.trim() || tok.display).slice(0, 10)), [tokens]);
  if (!n || !weights?.length) return null;

  const cell = compact ? Math.max(6, Math.min(14, Math.floor(150 / n))) : Math.max(14, Math.min(maxCell, Math.floor(620 / n)));
  const labelW = compact ? 0 : Math.min(90, 14 + Math.max(...labels.map((l) => l.length)) * 7);
  const top = compact ? 0 : labelW;
  const width = labelW + n * cell + 2;
  const height = top + n * cell + 2;
  const active = hover ?? focusCell;

  const onKeyDown = (e) => {
    const cur = focusCell ?? { i: selectedRow ?? 0, j: 0 };
    let { i, j } = cur;
    if (e.key === 'ArrowRight') j = Math.min(n - 1, j + 1);
    else if (e.key === 'ArrowLeft') j = Math.max(0, j - 1);
    else if (e.key === 'ArrowDown') i = Math.min(n - 1, i + 1);
    else if (e.key === 'ArrowUp') i = Math.max(0, i - 1);
    else if ((e.key === 'Enter' || e.key === ' ') && onCellClick) {
      e.preventDefault();
      onCellClick(i, j);
      return;
    } else if (e.key === 'Escape') {
      setFocusCell(null);
      return;
    } else return;
    e.preventDefault();
    const el = wrapRef.current?.querySelector(`[data-cell="${i}-${j}"]`);
    setFocusCell({ i, j, rect: el?.getBoundingClientRect() });
  };

  // Fixed positioning (from the cell's on-screen rectangle) so scroll containers never clip the tooltip.
  const tipStyle = (rect) => {
    if (!rect) return { display: 'none' };
    const vw = window.innerWidth;
    const below = rect.bottom + 150 < window.innerHeight;
    return {
      left: Math.max(8, Math.min(rect.left, vw - 300)),
      top: below ? rect.bottom + 6 : rect.top - 6,
      transform: below ? undefined : 'translateY(-100%)',
    };
  };

  const tooltip = active && (
    <div className="pointer-events-none fixed z-50 w-72 max-w-[calc(100vw-16px)] rounded-xl border border-line bg-surface p-3 text-xs shadow-2xl" style={tipStyle(active.rect)}>
      <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
        <span className="mono rounded bg-surface-2 px-1">{labels[active.i]}</span>
        <span className="text-muted">→</span>
        <span className="mono rounded bg-surface-2 px-1">{labels[active.j]}</span>
      </div>
      <div className="mono mb-1 text-brand">
        {t('attention.weight')}: {(weights[active.i][active.j] * 100).toFixed(1)}%
      </div>
      <p className="leading-snug text-muted">{explainRelation(t, { tokens, pattern, i: active.i, j: active.j, weight: weights[active.i][active.j], causal })}</p>
    </div>
  );

  return (
    <figure className="min-w-0">
      {title && <figcaption className="mb-2 text-sm font-semibold">{title}</figcaption>}
      <div className="diagram-scroll relative" ref={wrapRef}>
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ '--diagram-min': `${width}px` }}
          role="grid"
          aria-label={t('attention.heatmapAria', { count: n })}
          tabIndex={compact ? -1 : 0}
          onKeyDown={compact ? undefined : onKeyDown}
          onBlur={() => setFocusCell(null)}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {!compact &&
            labels.map((l, k) => (
              <g key={`lbl-${k}`}>
                <text x={labelW - 6} y={top + k * cell + cell / 2 + 4} textAnchor="end" className="heatmap-label mono" fontSize="11" fill={selectedRow === k ? p.pos : p.muted} fontWeight={selectedRow === k ? 700 : 400}>
                  {l}
                </text>
                <text transform={`translate(${labelW + k * cell + cell / 2 + 4} ${top - 6}) rotate(-60)`} className="heatmap-label mono" fontSize="11" fill={p.muted}>
                  {l}
                </text>
              </g>
            ))}
          {weights.map((row, i) =>
            row.map((w, j) => {
              const masked = causal && j > i;
              const isHL = highlight && highlight.from === i && highlight.to === j;
              const isActive = active && active.i === i && active.j === j;
              const inRow = selectedRow === i;
              return (
                <g key={`${i}-${j}`}>
                  <rect
                    x={labelW + j * cell}
                    y={top + i * cell}
                    width={cell - 1}
                    height={cell - 1}
                    rx={compact ? 1 : 3}
                    fill={masked ? 'transparent' : heatColor(w, isDark, color)}
                    stroke={isHL || isActive ? p.ink : inRow && !compact ? p.pos : masked ? p.line : 'none'}
                    strokeWidth={isHL || isActive ? 2 : 1}
                    strokeDasharray={masked ? '2 2' : undefined}
                    style={{ transition: 'fill 300ms' }}
                    onMouseEnter={compact ? undefined : (e) => setHover({ i, j, rect: e.currentTarget.getBoundingClientRect() })}
                    onMouseLeave={compact ? undefined : () => setHover(null)}
                    onClick={onCellClick ? () => onCellClick(i, j) : undefined}
                    cursor={onCellClick ? 'pointer' : 'default'}
                    data-cell={`${i}-${j}`}
                    role={compact ? undefined : 'gridcell'}
                    aria-label={compact ? undefined : `${labels[i]} → ${labels[j]}: ${(w * 100).toFixed(1)}%`}
                  />
                  {showValues && !compact && !masked && cell >= 26 && (
                    <text x={labelW + j * cell + cell / 2 - 0.5} y={top + i * cell + cell / 2 + 3} textAnchor="middle" fontSize="9" fill={heatTextColor(w, isDark)} pointerEvents="none" className="mono">
                      {Math.round(w * 100)}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </svg>
        {!compact && tooltip}
      </div>
      {!compact && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span>{t('attention.rowsCols')}</span>
          <span className="flex items-center gap-1.5">
            0%
            <span className="h-2.5 w-20 rounded-full" style={{ background: `linear-gradient(90deg, ${heatColor(0, isDark, color)}, ${heatColor(1, isDark, color)})` }} />
            100%
          </span>
          {causal && (
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm border border-dashed border-line" />
              {t('attention.maskedLegend')}
            </span>
          )}
        </div>
      )}
    </figure>
  );
}

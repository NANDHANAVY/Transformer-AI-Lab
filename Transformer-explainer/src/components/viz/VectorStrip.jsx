import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext.jsx';
import { divergingColor, maxAbs as getMaxAbs } from './colors.js';

/**
 * A vector drawn as a strip of coloured cells (cyan = negative, purple = positive).
 * Hover or focus a cell to read its exact value.
 */
export default function VectorStrip({ values, label, maxAbs, cellSize = 18, showValues = false, ariaLabel, max = 64 }) {
  const { isDark } = useTheme();
  const [hover, setHover] = useState(null);
  const shown = values.slice(0, max);
  const m = maxAbs ?? getMaxAbs(shown);
  const summary = shown.map((v) => v.toFixed(2)).join(', ');

  return (
    <div className="min-w-0">
      {label && (
        <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
          <span className="font-semibold text-ink">{label}</span>
          <span className="mono text-muted">
            {hover !== null ? `d${hover} = ${shown[hover].toFixed(3)}` : `[${values.length}]`}
          </span>
        </div>
      )}
      <div className="scroll-x">
        <div className="flex gap-[2px]" role="img" aria-label={ariaLabel ?? `${label ?? 'vector'}: ${summary}`}>
          {shown.map((v, i) => (
            <motion.div
              key={i}
              className="mono grid shrink-0 place-items-center rounded-[4px] text-[9px] font-semibold"
              style={{ width: cellSize, height: showValues ? cellSize + 6 : cellSize, color: Math.abs(v) / m > 0.55 ? '#fff' : 'var(--ink)' }}
              animate={{ backgroundColor: divergingColor(v, m, isDark) }}
              transition={{ duration: 0.35 }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              title={`d${i}: ${v.toFixed(3)}`}
            >
              {showValues ? v.toFixed(1) : null}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ColorLegend({ negLabel, posLabel }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted" aria-hidden="true">
      <span>{negLabel}</span>
      <span className="h-2.5 w-24 rounded-full" style={{ background: 'linear-gradient(90deg, var(--brand-3), var(--surface-2), var(--brand))' }} />
      <span>{posLabel}</span>
    </div>
  );
}

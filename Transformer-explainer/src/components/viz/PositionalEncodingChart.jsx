import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { line, scaleLinear, curveMonotoneX } from 'd3';
import { useTheme } from '../../context/ThemeContext.jsx';
import { positionalEncoding, positionalMatrix } from '../../services/embedding.js';
import { divergingColor, palette } from './colors.js';

/**
 * Left: heatmap of PE values (rows = positions, columns = dimensions). Click a column to plot it.
 * Right: the sine/cosine wave of the chosen dimension, with the sentence's token positions marked.
 */
export default function PositionalEncodingChart({ dModel, length, selectedPos = 0 }) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const p = palette(isDark);
  const [dim, setDim] = useState(0);
  const d = Math.min(dim, dModel - 1);
  const rows = Math.max(8, Math.min(32, length));
  const matrix = useMemo(() => positionalMatrix(rows, dModel), [rows, dModel]);

  const cw = Math.max(5, Math.min(16, Math.floor(360 / dModel)));
  const ch = Math.max(6, Math.min(14, Math.floor(260 / rows)));
  const hmW = dModel * cw + 30;
  const hmH = rows * ch + 20;

  const WW = 380;
  const WH = 200;
  const maxPos = Math.max(20, rows);
  const sx = scaleLinear().domain([0, maxPos]).range([30, WW - 10]);
  const sy = scaleLinear().domain([-1.1, 1.1]).range([WH - 24, 12]);
  const samples = useMemo(() => Array.from({ length: maxPos * 4 + 1 }, (_, k) => k / 4), [maxPos]);
  const wave = line()
    .x((pos) => sx(pos))
    .y((pos) => sy(positionalEncoding(pos, dModel)[d]))
    .curve(curveMonotoneX)(samples);
  const wave2 = line()
    .x((pos) => sx(pos))
    .y((pos) => sy(positionalEncoding(pos, dModel)[Math.min(dModel - 1, d + 6)]))
    .curve(curveMonotoneX)(samples);
  const freq = 1 / Math.pow(10000, (2 * Math.floor(d / 2)) / dModel);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <figure className="min-w-0">
        <figcaption className="mb-2 text-sm font-semibold">{t('embeddings.peHeatmap')}</figcaption>
        <div className="diagram-scroll">
          <svg width={hmW} height={hmH} viewBox={`0 0 ${hmW} ${hmH}`} role="img" aria-label={t('embeddings.peHeatmapAria', { rows, dims: dModel })}>
            {matrix.map((row, pos) =>
              row.map((v, k) => (
                <rect
                  key={`${pos}-${k}`}
                  x={30 + k * cw}
                  y={pos * ch}
                  width={cw - 1}
                  height={ch - 1}
                  fill={divergingColor(v, 1, isDark)}
                  stroke={k === d ? p.ink : pos === selectedPos ? p.pos : 'none'}
                  strokeWidth={k === d || pos === selectedPos ? 1 : 0}
                  onClick={() => setDim(k)}
                  cursor="pointer"
                >
                  <title>{`pos ${pos}, d${k}: ${v.toFixed(3)}`}</title>
                </rect>
              )),
            )}
            {matrix.map((_, pos) =>
              pos % 4 === 0 ? (
                <text key={pos} x={24} y={pos * ch + ch - 1} fontSize="9" textAnchor="end" fill={p.muted}>
                  {pos}
                </text>
              ) : null,
            )}
            <text x={30} y={hmH - 4} fontSize="9" fill={p.muted}>
              d0 → d{dModel - 1}
            </text>
          </svg>
        </div>
        <p className="mt-2 text-xs text-muted">{t('embeddings.peHeatmapHint')}</p>
      </figure>

      <figure className="min-w-0">
        <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <span>{t('embeddings.peWave', { dim: d })}</span>
          <label className="flex items-center gap-2 text-xs font-normal text-muted">
            {t('embeddings.dimension')}
            <input type="range" min={0} max={dModel - 1} value={d} onChange={(e) => setDim(Number(e.target.value))} className="range w-28" aria-label={t('embeddings.dimension')} />
          </label>
        </figcaption>
        <svg viewBox={`0 0 ${WW} ${WH}`} width="100%" role="img" aria-label={t('embeddings.peWaveAria', { dim: d })}>
          <line x1={30} x2={WW - 10} y1={sy(0)} y2={sy(0)} stroke={p.line} />
          <path d={wave2} fill="none" stroke={p.neg} strokeWidth={1.5} strokeOpacity={0.45} strokeDasharray="4 3" />
          <path d={wave} fill="none" stroke={p.pos} strokeWidth={2.5} />
          {Array.from({ length }, (_, pos) => (
            <circle key={pos} cx={sx(pos)} cy={sy(positionalEncoding(pos, dModel)[d])} r={pos === selectedPos ? 5 : 3} fill={pos === selectedPos ? p.ink : p.pos} />
          ))}
          {[0, 5, 10, 15, 20].filter((v) => v <= maxPos).map((v) => (
            <text key={v} x={sx(v)} y={WH - 6} fontSize="9" textAnchor="middle" fill={p.muted}>
              {v}
            </text>
          ))}
        </svg>
        <p className="mt-1 text-xs text-muted">
          {t('embeddings.peWaveHint', { fn: d % 2 === 0 ? 'sin' : 'cos', freq: freq.toPrecision(2), other: Math.min(dModel - 1, d + 6) })}
        </p>
      </figure>
    </div>
  );
}

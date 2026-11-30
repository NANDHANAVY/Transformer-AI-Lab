import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { scaleLinear } from 'd3';
import { useTheme } from '../context/ThemeContext.jsx';
import { pca2d, tokenEmbedding, REFERENCE_WORDS, categoryOf } from '../services/embedding.js';
import { cosineSimilarity } from '../services/math.js';
import { palette, tokenColor } from './viz/colors.js';

const W = 560;
const H = 380;
const PAD = 36;

/**
 * 2-D map of the embedding space (PCA projection of the d-dimensional vectors).
 * Words with similar meaning land close together; the selected token is linked to its nearest neighbours.
 */
export default function EmbeddingVisualizer({ tokens, embeddings, selected, onSelect, dModel, showReferences = true }) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const p = palette(isDark);
  const [hover, setHover] = useState(null);

  const points = useMemo(() => {
    const seen = new Set();
    const items = [];
    tokens.forEach((tok, i) => {
      const key = tok.text.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      items.push({ kind: 'token', label: tok.text.trim(), index: i, hue: tok.hue, vec: embeddings[i] });
    });
    if (showReferences) {
      REFERENCE_WORDS.forEach((w) => {
        if (seen.has(w)) return;
        seen.add(w);
        items.push({ kind: 'ref', label: w, vec: tokenEmbedding(` ${w}`, dModel) });
      });
    }
    const xy = pca2d(items.map((it) => it.vec));
    return items.map((it, k) => ({ ...it, x: xy[k][0], y: xy[k][1], category: categoryOf(it.label) }));
  }, [tokens, embeddings, showReferences, dModel]);

  const xs = points.map((pt) => pt.x);
  const ys = points.map((pt) => pt.y);
  const sx = scaleLinear().domain([Math.min(...xs, -1), Math.max(...xs, 1)]).range([PAD, W - PAD]).nice();
  const sy = scaleLinear().domain([Math.min(...ys, -1), Math.max(...ys, 1)]).range([H - PAD, PAD]).nice();

  const selPoint = points.find((pt) => pt.kind === 'token' && tokens[pt.index]?.text.trim().toLowerCase() === tokens[selected]?.text.trim().toLowerCase());
  const neighbours = useMemo(() => {
    if (!selPoint) return [];
    return points
      .filter((pt) => pt !== selPoint)
      .map((pt) => ({ pt, sim: cosineSimilarity(selPoint.vec, pt.vec) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 3);
  }, [points, selPoint]);

  return (
    <figure className="min-w-0">
      <div className="diagram-scroll rounded-xl border border-line bg-surface-2/40">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ '--diagram-min': '420px' }} role="img" aria-label={t('embeddings.spaceAria')}>
          <line x1={PAD} x2={W - PAD} y1={sy(0)} y2={sy(0)} stroke={p.line} />
          <line y1={PAD} y2={H - PAD} x1={sx(0)} x2={sx(0)} stroke={p.line} />
          <text x={W - PAD} y={sy(0) - 6} textAnchor="end" fontSize="10" fill={p.muted}>PC1</text>
          <text x={sx(0) + 6} y={PAD + 4} fontSize="10" fill={p.muted}>PC2</text>

          {selPoint &&
            neighbours.map(({ pt, sim }) => (
              <g key={`n-${pt.label}`}>
                <motion.line
                  initial={false}
                  animate={{ x1: sx(selPoint.x), y1: sy(selPoint.y), x2: sx(pt.x), y2: sy(pt.y) }}
                  stroke={p.pos}
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
                <text x={(sx(selPoint.x) + sx(pt.x)) / 2} y={(sy(selPoint.y) + sy(pt.y)) / 2 - 4} fontSize="9" fill={p.pos} textAnchor="middle" className="mono">
                  {sim.toFixed(2)}
                </text>
              </g>
            ))}

          {points.map((pt) => {
            const isSel = pt === selPoint;
            const isToken = pt.kind === 'token';
            const c = isToken ? tokenColor(pt.hue, isDark) : p.muted;
            return (
              <motion.g
                key={`${pt.kind}-${pt.label}`}
                initial={false}
                animate={{ x: sx(pt.x), y: sy(pt.y) }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                onMouseEnter={() => setHover(pt)}
                onMouseLeave={() => setHover(null)}
                onClick={isToken ? () => onSelect?.(pt.index) : undefined}
                cursor={isToken ? 'pointer' : 'default'}
              >
                {isToken ? (
                  <circle r={isSel ? 9 : 6.5} fill={c} stroke={isSel ? p.ink : p.surface} strokeWidth={isSel ? 2.5 : 1.5} />
                ) : (
                  <rect x={-4} y={-4} width={8} height={8} transform="rotate(45)" fill="none" stroke={c} strokeWidth={1.5} />
                )}
                <text x={10} y={4} fontSize={isToken ? 12 : 10} fontWeight={isToken ? 600 : 400} fill={isToken ? p.ink : p.muted}>
                  {pt.label.slice(0, 14)}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" /> {t('embeddings.legendToken')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 border border-muted" /> {t('embeddings.legendRef')}
        </span>
        <span aria-live="polite">
          {hover ? `${hover.label} · ${hover.category ? t(`embeddings.categories.${hover.category}`) : t('embeddings.categories.unknown')}` : t('embeddings.spaceHint')}
        </span>
      </figcaption>
    </figure>
  );
}

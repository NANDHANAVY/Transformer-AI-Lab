import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext.jsx';
import { divergingColor, maxAbs, palette } from './viz/colors.js';

const W = 780;
const H = 420;
const X = [90, 390, 690];

function spread(count, top = 50, bottom = H - 40) {
  if (count === 1) return [(top + bottom) / 2];
  const step = (bottom - top) / (count - 1);
  return Array.from({ length: count }, (_, i) => top + i * step);
}

/**
 * Feed-forward network: input vector → hidden layer (activation) → output vector.
 * Line colour = weight sign (purple +, cyan −), opacity = |weight|. Hollow hidden nodes are inactive
 * (activation output ≈ 0). The strongest paths animate to show information flowing forward.
 */
export default function NeuralNetworkDiagram({ input, pre, post, out, weights, activation, maxInputs = 8, maxHidden = 20 }) {
  const { t } = useTranslation();
  const { isDark, motionEnabled } = useTheme();
  const p = palette(isDark);
  const [hover, setHover] = useState(null);

  const nIn = Math.min(maxInputs, input.length);
  const nHid = Math.min(maxHidden, post.length);
  const nOut = Math.min(maxInputs, out.length);
  const yIn = spread(nIn);
  const yHid = spread(nHid, 30, H - 20);
  const yOut = spread(nOut);

  const scales = useMemo(
    () => ({ in: maxAbs(input), pre: maxAbs(pre), post: maxAbs(post), out: maxAbs(out), w1: maxAbs(weights.W1.flat()), w2: maxAbs(weights.W2.flat()) }),
    [input, pre, post, out, weights],
  );

  // Contribution of each connection for the current input = weight × incoming activation.
  const edges1 = useMemo(() => {
    const list = [];
    for (let i = 0; i < nIn; i++) for (let h = 0; h < nHid; h++) list.push({ i, h, w: weights.W1[i][h], c: Math.abs(weights.W1[i][h] * input[i]) });
    return list;
  }, [weights, input, nIn, nHid]);
  const edges2 = useMemo(() => {
    const list = [];
    for (let h = 0; h < nHid; h++) for (let o = 0; o < nOut; o++) list.push({ h, o, w: weights.W2[h][o], c: Math.abs(weights.W2[h][o] * post[h]) });
    return list;
  }, [weights, post, nHid, nOut]);
  const strong1 = useMemo(() => new Set([...edges1].sort((a, b) => b.c - a.c).slice(0, 10).map((e) => `${e.i}-${e.h}`)), [edges1]);
  const strong2 = useMemo(() => new Set([...edges2].sort((a, b) => b.c - a.c).slice(0, 10).map((e) => `${e.h}-${e.o}`)), [edges2]);

  const active = post.filter((v) => Math.abs(v) > 1e-3).length;

  return (
    <figure className="min-w-0">
      <div className="diagram-scroll rounded-xl border border-line bg-surface-2/40">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ '--diagram-min': '560px' }} role="img" aria-label={t('ffn.diagramAria', { inputs: input.length, hidden: post.length, activation })}>
          {edges1.map((e) => {
            const strong = strong1.has(`${e.i}-${e.h}`);
            return (
              <line
                key={`a${e.i}-${e.h}`}
                x1={X[0] + 14}
                y1={yIn[e.i]}
                x2={X[1] - 14}
                y2={yHid[e.h]}
                stroke={e.w >= 0 ? p.pos : p.neg}
                strokeOpacity={strong ? 0.9 : 0.05 + 0.3 * (Math.abs(e.w) / scales.w1)}
                strokeWidth={strong ? 2 : 0.8}
                className={strong && motionEnabled ? 'flow-dash' : ''}
              />
            );
          })}
          {edges2.map((e) => {
            const strong = strong2.has(`${e.h}-${e.o}`);
            return (
              <line
                key={`b${e.h}-${e.o}`}
                x1={X[1] + 14}
                y1={yHid[e.h]}
                x2={X[2] - 14}
                y2={yOut[e.o]}
                stroke={e.w >= 0 ? p.pos : p.neg}
                strokeOpacity={strong ? 0.9 : 0.05 + 0.3 * (Math.abs(e.w) / scales.w2)}
                strokeWidth={strong ? 2 : 0.8}
                className={strong && motionEnabled ? 'flow-dash' : ''}
              />
            );
          })}

          {yIn.map((cy, i) => (
            <g key={`in${i}`}>
              <motion.circle cx={X[0]} cy={cy} r={13} animate={{ fill: divergingColor(input[i], scales.in, isDark) }} stroke={p.line} />
              <text x={X[0] - 22} y={cy + 4} textAnchor="end" fontSize="10" fill={p.muted} className="mono">
                {input[i].toFixed(2)}
              </text>
            </g>
          ))}
          {yHid.map((cy, h) => {
            const inactive = Math.abs(post[h]) < 1e-3;
            const r = nHid > 16 ? 8 : 11;
            return (
              <g key={`h${h}`} onMouseEnter={() => setHover(h)} onMouseLeave={() => setHover(null)} cursor="help">
                <motion.circle
                  cx={X[1]}
                  cy={cy}
                  r={r}
                  animate={{ fill: inactive ? (isDark ? '#141228' : '#ffffff') : divergingColor(post[h], scales.post, isDark) }}
                  stroke={hover === h ? p.ink : inactive ? p.muted : p.line}
                  strokeWidth={hover === h ? 2 : 1}
                  strokeDasharray={inactive ? '2 2' : undefined}
                />
              </g>
            );
          })}
          {yOut.map((cy, o) => (
            <g key={`out${o}`}>
              <motion.circle cx={X[2]} cy={cy} r={13} animate={{ fill: divergingColor(out[o], scales.out, isDark) }} stroke={p.line} />
              <text x={X[2] + 22} y={cy + 4} fontSize="10" fill={p.muted} className="mono">
                {out[o].toFixed(2)}
              </text>
            </g>
          ))}

          <text x={X[0]} y={22} textAnchor="middle" fontSize="12" fontWeight="700" fill={p.ink}>
            {t('ffn.inputLayer', { n: input.length })}
          </text>
          <text x={X[1]} y={16} textAnchor="middle" fontSize="12" fontWeight="700" fill={p.pos}>
            {t('ffn.hiddenLayer', { n: post.length })}
          </text>
          <text x={X[2]} y={22} textAnchor="middle" fontSize="12" fontWeight="700" fill={p.ink}>
            {t('ffn.outputLayer', { n: out.length })}
          </text>
          {input.length > nIn && (
            <text x={X[0]} y={H - 8} textAnchor="middle" fontSize="10" fill={p.muted}>
              {t('ffn.moreNeurons', { n: input.length - nIn })}
            </text>
          )}
          {post.length > nHid && (
            <text x={X[1]} y={H - 4} textAnchor="middle" fontSize="10" fill={p.muted}>
              {t('ffn.moreNeurons', { n: post.length - nHid })}
            </text>
          )}
        </svg>
      </div>
      <figcaption className="mt-2 flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted" aria-live="polite">
        {hover !== null ? (
          <span className="mono text-ink">
            h{hover}: {t('ffn.pre')} = {pre[hover].toFixed(3)} → {activation.toUpperCase()} → {t('ffn.post')} = {post[hover].toFixed(3)}
          </span>
        ) : (
          <>
            <span>{t('ffn.activeNeurons', { active, total: post.length })}</span>
            <span>{t('ffn.diagramHint')}</span>
          </>
        )}
      </figcaption>
    </figure>
  );
}

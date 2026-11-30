import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext.jsx';
import { divergingColor, maxAbs, palette, tokenColor } from './viz/colors.js';
import { explainRelation } from './viz/explain.js';

const COLS = { tok: 8, q: 168, k: 350, v: 520, out: 690 };
const NODE_CELLS = 6;
const CELL = 7;

/**
 * Animated self-attention diagram for one head.
 *  tokens → Q/K/V vectors → Q·K edges (thickness/opacity = attention weight) → weighted V flow → output.
 * `phase` (0–6) spotlights one step of the walkthrough; null shows everything.
 */
export default function AttentionDiagram({ tokens, head, selected, onSelect, highlight, color, causal = true, phase = null }) {
  const { t } = useTranslation();
  const { isDark, motionEnabled } = useTheme();
  const p = palette(isDark);
  const [hoverKey, setHoverKey] = useState(null);
  const n = tokens.length;

  const rowH = Math.max(28, Math.min(44, Math.floor(560 / Math.max(n, 1))));
  const top = 56;
  const width = 780;
  const height = top + n * rowH + 16;
  const y = (i) => top + i * rowH + rowH / 2;

  const scales = useMemo(() => {
    if (!head) return null;
    return { q: maxAbs(head.Q.flat()), k: maxAbs(head.K.flat()), v: maxAbs(head.V.flat()), o: maxAbs(head.output.flat()) };
  }, [head]);

  if (!head || !n) return null;
  const s = Math.min(selected, n - 1);
  const weights = head.weights[s];
  const nodeW = Math.min(NODE_CELLS, head.dHead) * CELL;
  const qColor = '#8b5cf6';
  const kColor = '#3b82f6';
  const vColor = '#06b6d4';
  const edgeColor = color ?? qColor;

  // Which parts are emphasised in the current walkthrough phase.
  const show = {
    tokens: phase === null || phase <= 1 || phase === 6,
    qkv: phase === null || phase === 2,
    scores: phase === null || phase === 3 || phase === 4,
    percents: phase === null || phase === 4 || phase === 5,
    flow: phase === null || phase === 5 || phase === 6,
    output: phase === null || phase >= 5,
  };
  const dimmed = (on) => (on ? 1 : 0.18);

  const vecNode = (vec, x, cy, max, label, accent, emphasise) => (
    <g transform={`translate(${x - nodeW / 2} ${cy - 7})`} aria-label={label}>
      <rect x={-3} y={-3} width={nodeW + 6} height={20} rx={6} fill={p.surface} stroke={emphasise ? accent : p.line} strokeWidth={emphasise ? 2 : 1} />
      {vec.slice(0, NODE_CELLS).map((v, d) => (
        <rect key={d} x={d * CELL} y={0} width={CELL - 1} height={14} rx={1.5} fill={divergingColor(v, max, isDark)} />
      ))}
    </g>
  );

  const qkPath = (j) => {
    const x1 = COLS.q + nodeW / 2 + 4;
    const x2 = COLS.k - nodeW / 2 - 4;
    const mid = (x1 + x2) / 2;
    return `M${x1} ${y(s)} C${mid} ${y(s)} ${mid} ${y(j)} ${x2} ${y(j)}`;
  };
  const vPath = (j) => {
    const x1 = COLS.v + nodeW / 2 + 4;
    const x2 = COLS.out - 22;
    const mid = (x1 + x2) / 2;
    return `M${x1} ${y(j)} C${mid} ${y(j)} ${mid} ${y(s)} ${x2} ${y(s)}`;
  };

  const keyInfo = hoverKey !== null ? { j: hoverKey, raw: head.rawScores[s][hoverKey], bias: head.bias[s][hoverKey], w: weights[hoverKey] } : null;

  return (
    <figure className="min-w-0">
      <div className="diagram-scroll rounded-xl border border-line bg-surface-2/40">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ '--diagram-min': '600px' }} role="img" aria-label={t('attention.diagramAria', { token: tokens[s].text.trim() })}>
          {/* Column headers */}
          {[
            ['tok', t('attention.cols.tokens'), p.muted, 'start'],
            ['q', t('attention.cols.query'), qColor, 'middle'],
            ['k', t('attention.cols.key'), kColor, 'middle'],
            ['v', t('attention.cols.value'), vColor, 'middle'],
            ['out', t('attention.cols.output'), edgeColor, 'middle'],
          ].map(([key, label, c, anchor]) => (
            <text key={key} x={key === 'tok' ? COLS.tok : key === 'out' ? COLS.out - 8 : COLS[key]} y={28} textAnchor={anchor} fontSize="13" fontWeight="700" fill={c}>
              {label}
            </text>
          ))}

          {/* Row guide lines: each token is projected into its own Q, K and V */}
          <g opacity={dimmed(show.qkv) * 0.9}>
            {tokens.map((tok, i) => (
              <line key={`g${i}`} x1={COLS.tok + 112} x2={COLS.v - nodeW / 2} y1={y(i)} y2={y(i)} stroke={p.line} strokeDasharray={show.qkv && phase === 2 ? '4 4' : undefined} className={phase === 2 ? 'flow-dash' : ''} />
            ))}
          </g>

          {/* Q·K attention edges for the selected token */}
          <g opacity={dimmed(show.scores)}>
            {tokens.map((_, j) => {
              if (causal && j > s) return null;
              const w = weights[j];
              const isHL = highlight && highlight.from === s && highlight.to === j;
              return (
                <path
                  key={`qk${j}`}
                  d={qkPath(j)}
                  fill="none"
                  stroke={isHL ? p.ink : edgeColor}
                  strokeWidth={1 + w * 10}
                  strokeOpacity={isHL ? 0.95 : 0.12 + w * 0.88}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-width 350ms, stroke-opacity 350ms' }}
                />
              );
            })}
          </g>

          {/* Weighted value flow into the selected token's output */}
          <g opacity={dimmed(show.flow)}>
            {tokens.map((_, j) => {
              if (causal && j > s) return null;
              const w = weights[j];
              const d = vPath(j);
              const isHL = highlight && highlight.from === s && highlight.to === j;
              return (
                <g key={`v${j}`}>
                  <path d={d} fill="none" stroke={isHL ? p.ink : vColor} strokeWidth={1 + w * 8} strokeOpacity={isHL ? 0.9 : 0.1 + w * 0.8} strokeLinecap="round" style={{ transition: 'stroke-width 350ms' }} />
                  {motionEnabled && show.flow && w > 0.03 &&
                    Array.from({ length: w > 0.3 ? 3 : w > 0.1 ? 2 : 1 }, (_, k) => (
                      <circle key={k} r={2 + w * 4} fill={vColor}>
                        <animateMotion dur={`${1.8 - w * 0.6}s`} begin={`${(k * 0.55).toFixed(2)}s`} repeatCount="indefinite" path={d} />
                      </circle>
                    ))}
                </g>
              );
            })}
          </g>

          {/* Rows: token label, Q, K, V nodes, weight %, output node */}
          {tokens.map((tok, i) => {
            const isSel = i === s;
            const masked = causal && i > s;
            const label = (tok.text.trim() || tok.display).slice(0, 12);
            return (
              <g key={`row${i}`}>
                <g
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSel}
                  aria-label={t('attention.selectTokenAria', { token: label })}
                  onClick={() => onSelect?.(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect?.(i);
                    }
                  }}
                  cursor="pointer"
                  opacity={dimmed(show.tokens || isSel)}
                  className="focus:outline-none [&:focus-visible>rect]:stroke-[3px]"
                >
                  <rect x={COLS.tok} y={y(i) - rowH / 2 + 3} width={104} height={rowH - 6} rx={8} fill={isSel ? tokenColor(tok.hue, isDark) : p.surface} stroke={tokenColor(tok.hue, isDark)} strokeWidth={isSel ? 2 : 1} />
                  <text x={COLS.tok + 10} y={y(i) + 4} fontSize="13" fontWeight={isSel ? 700 : 500} fill={isSel ? (isDark ? '#0b0a16' : '#fff') : p.ink} className="mono">
                    {label}
                  </text>
                  <text x={COLS.tok + 98} y={y(i) + 4} fontSize="9" textAnchor="end" fill={isSel ? (isDark ? '#0b0a16' : '#fff') : p.muted}>
                    {i}
                  </text>
                </g>
                <g opacity={dimmed(show.qkv || (show.scores && isSel))}>{vecNode(head.Q[i], COLS.q, y(i), scales.q, `Q${i}`, qColor, isSel)}</g>
                <g
                  opacity={masked ? 0.25 : dimmed(show.qkv || show.scores)}
                  onMouseEnter={() => setHoverKey(i)}
                  onMouseLeave={() => setHoverKey(null)}
                >
                  {vecNode(head.K[i], COLS.k, y(i), scales.k, `K${i}`, kColor, !masked && weights[i] > 0.3)}
                </g>
                <g opacity={masked ? 0.25 : dimmed(show.qkv || show.flow)}>{vecNode(head.V[i], COLS.v, y(i), scales.v, `V${i}`, vColor, !masked && weights[i] > 0.3)}</g>
                {!masked && (
                  <text x={COLS.k + nodeW / 2 + 10} y={y(i) + 4} fontSize="11" fontWeight="700" fill={edgeColor} opacity={dimmed(show.percents)} className="mono">
                    {(weights[i] * 100).toFixed(0)}%
                  </text>
                )}
                {masked && (
                  <text x={COLS.k + nodeW / 2 + 10} y={y(i) + 4} fontSize="10" fill={p.muted} opacity={0.7}>
                    {t('attention.masked')}
                  </text>
                )}
                {isSel ? (
                  <g opacity={dimmed(show.output)}>
                    <circle cx={COLS.out - 10} cy={y(i)} r={12} fill={edgeColor} className={motionEnabled ? 'glow' : ''} />
                    <g transform={`translate(${COLS.out + 8} ${y(i) - 7})`}>
                      {head.output[i].slice(0, NODE_CELLS).map((v, d) => (
                        <rect key={d} x={d * CELL} y={0} width={CELL - 1} height={14} rx={1.5} fill={divergingColor(v, scales.o, isDark)} />
                      ))}
                    </g>
                  </g>
                ) : (
                  <circle cx={COLS.out - 10} cy={y(i)} r={4} fill={p.line} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 min-h-10 text-xs leading-relaxed text-muted" aria-live="polite">
        {keyInfo ? (
          <span>
            <span className="mono font-semibold text-ink">
              q·k/√d = {keyInfo.raw.toFixed(2)} × {head.alpha} + {t('attention.patternBias')} {keyInfo.bias.toFixed(2)} → {(keyInfo.w * 100).toFixed(1)}%
            </span>{' '}
            — {explainRelation(t, { tokens, pattern: head.pattern, i: s, j: keyInfo.j, weight: keyInfo.w, causal })}
          </span>
        ) : (
          t('attention.diagramHint')
        )}
      </figcaption>
    </figure>
  );
}

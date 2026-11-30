import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext.jsx';
import { palette, tokenColor, divergingColor } from '../viz/colors.js';
import { tokenEmbedding } from '../../services/embedding.js';

const W = 520;
const H = 440;

/**
 * Animated preview of a sentence flowing through a transformer, bottom to top:
 * tokens → embeddings → attention → MLP → next-token probabilities. Driven by the visitor's own tokens.
 */
export default function HeroArchitecture({ tokens, predictions = [] }) {
  const { t } = useTranslation();
  const { isDark, motionEnabled } = useTheme();
  const p = palette(isDark);
  const shown = tokens.filter((tok) => tok.kind !== 'space').slice(-6);
  const n = Math.max(shown.length, 1);
  const xs = shown.map((_, i) => 60 + ((W - 120) * (i + 0.5)) / n);
  const vecs = useMemo(() => shown.map((tok) => tokenEmbedding(tok.text, 6)), [shown]);

  const Y = { token: 396, emb: 322, attn: 236, mlp: 160, out: 70 };
  const arcs = [];
  for (let i = 0; i < shown.length; i++) {
    for (let j = 0; j < i; j++) {
      const strength = 1 / (1 + (i - j)) + (j === 0 ? 0.2 : 0);
      arcs.push({ i, j, strength });
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t('home.heroDiagramAria')}>
      <defs>
        <linearGradient id="hero-g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="0.5" stopColor="#2563eb" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>

      {/* Stage labels */}
      {[
        [Y.emb, t('home.stages.embedding')],
        [Y.attn, t('home.stages.attention')],
        [Y.mlp, t('home.stages.mlp')],
        [Y.out - 34, t('home.stages.output')],
      ].map(([y, label]) => (
        <text key={label} x={8} y={y - 22} fontSize="11" fontWeight="600" fill={p.muted}>
          {label}
        </text>
      ))}

      {/* Vertical flow lines with particles */}
      {xs.map((x, i) => {
        const d = `M${x} ${Y.token - 18} V${Y.out + 20}`;
        return (
          <g key={`flow${i}`}>
            <path d={d} stroke={p.line} strokeWidth={2} />
            {motionEnabled && (
              <circle r={3.5} fill="url(#hero-g)">
                <animateMotion dur="3.2s" begin={`${i * 0.35}s`} repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}

      {/* Attention arcs */}
      {arcs.map(({ i, j, strength }) => (
        <path
          key={`arc${i}-${j}`}
          d={`M${xs[i]} ${Y.attn} Q ${(xs[i] + xs[j]) / 2} ${Y.attn - 40 - (i - j) * 10} ${xs[j]} ${Y.attn}`}
          fill="none"
          stroke="#8b5cf6"
          strokeWidth={1 + strength * 3}
          strokeOpacity={0.15 + strength * 0.5}
          className={motionEnabled ? 'pulse-soft' : ''}
          style={{ animationDelay: `${(i + j) * 0.2}s` }}
        />
      ))}

      {/* Embedding vectors */}
      {vecs.map((vec, i) => (
        <g key={`emb${i}`} transform={`translate(${xs[i] - 21} ${Y.emb - 8})`}>
          {vec.map((v, d) => (
            <rect key={d} x={d * 7} y={0} width={6} height={16} rx={1.5} fill={divergingColor(v, 1.6, isDark)} />
          ))}
        </g>
      ))}

      {/* Attention + MLP nodes */}
      {xs.map((x, i) => (
        <g key={`nodes${i}`}>
          <circle cx={x} cy={Y.attn} r={9} fill={p.surface} stroke="#8b5cf6" strokeWidth={2} />
          <rect x={x - 14} y={Y.mlp - 10} width={28} height={20} rx={6} fill={p.surface} stroke="#3b82f6" strokeWidth={2} />
          <circle cx={x - 5} cy={Y.mlp} r={2.5} fill="#3b82f6" />
          <circle cx={x + 5} cy={Y.mlp} r={2.5} fill="#06b6d4" />
        </g>
      ))}

      {/* Output probabilities for the last token */}
      <g transform={`translate(${W / 2 - 110} ${Y.out - 26})`}>
        <rect x={-10} y={-8} width={240} height={predictions.length * 20 + 12} rx={12} fill={p.surface} stroke={p.line} />
        {predictions.slice(0, 3).map((pred, k) => (
          <g key={pred.token} transform={`translate(0 ${k * 20})`}>
            <text x={0} y={10} fontSize="11" fill={p.ink} className="mono">
              {pred.token.replace(/ /g, '·').slice(0, 10)}
            </text>
            <motion.rect x={82} y={1} height={12} rx={3} fill="url(#hero-g)" initial={false} animate={{ width: Math.max(4, pred.finalProb * 120) }} />
            <text x={210} y={11} fontSize="10" textAnchor="end" fill={p.muted} className="mono">
              {Math.round(pred.finalProb * 100)}%
            </text>
          </g>
        ))}
      </g>

      {/* Token chips */}
      {shown.map((tok, i) => {
        const label = (tok.text.trim() || tok.display).slice(0, 8);
        const w = Math.max(36, label.length * 8 + 14);
        return (
          <motion.g key={`${tok.index}-${tok.text}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <rect x={xs[i] - w / 2} y={Y.token - 16} width={w} height={30} rx={9} fill={tokenColor(tok.hue, isDark)} fillOpacity={0.2} stroke={tokenColor(tok.hue, isDark)} />
            <text x={xs[i]} y={Y.token + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill={p.ink}>
              {label}
            </text>
          </motion.g>
        );
      })}
    </svg>
  );
}

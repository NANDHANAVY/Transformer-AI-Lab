import { useTranslation } from 'react-i18next';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '../context/ThemeContext.jsx';
import { displayText } from '../services/tokenizer.js';
import { palette } from './viz/colors.js';

function ChartTooltip({ active, payload, t }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-surface p-3 text-xs shadow-2xl">
      <div className="mono mb-1 font-semibold text-ink">"{d.label}"</div>
      <div className="mono text-muted">logit: {d.logit.toFixed(2)}</div>
      <div className="mono text-muted">
        {t('prediction.afterTemperature')}: {(d.prob * 100).toFixed(2)}%
      </div>
      <div className="mono text-brand">
        {t('prediction.afterFiltering')}: {(d.finalProb * 100).toFixed(2)}%
      </div>
      {!d.kept && <div className="mt-1 text-warn">{!d.keptByK ? t('prediction.removedByK') : t('prediction.removedByP')}</div>}
    </div>
  );
}

/**
 * Horizontal bar chart of next-token candidates. Removed candidates (top-k / top-p) are greyed out.
 * `mode` = 'final' shows renormalised probabilities after filtering; 'raw' shows softmax(logits / T).
 */
export default function ProbabilityChart({ distribution, mode = 'final', maxBars = 12, onPick, chosen }) {
  const { t } = useTranslation();
  const { isDark, motionEnabled } = useTheme();
  const p = palette(isDark);
  const data = distribution.slice(0, maxBars).map((d) => ({
    ...d,
    label: displayText(d.token),
    value: (mode === 'final' ? d.finalProb : d.prob) * 100,
  }));
  data.forEach((d) => {
    d.labelText = mode === 'final' && !d.kept ? '0% ✕' : `${d.value.toFixed(1)}%`;
  });
  const max = Math.max(5, ...data.map((d) => d.value));

  return (
    <div className="h-[380px] w-full" role="img" aria-label={t('prediction.chartAria', { top: data[0]?.label ?? '', pct: data[0]?.value.toFixed(1) ?? 0 })}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 4 }}>
          <XAxis type="number" domain={[0, Math.ceil(max / 10) * 10]} tick={{ fill: p.muted, fontSize: 11 }} tickFormatter={(v) => `${v}%`} stroke={p.line} />
          <YAxis type="category" dataKey="label" width={96} tick={{ fill: p.ink, fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }} stroke={p.line} interval={0} />
          <Tooltip content={<ChartTooltip t={t} />} cursor={{ fill: p.line, fillOpacity: 0.4 }} />
          <Bar
            dataKey="value"
            radius={[0, 6, 6, 0]}
            isAnimationActive={motionEnabled}
            animationDuration={400}
            onClick={onPick ? (entry) => entry?.kept && onPick(entry.payload ?? entry) : undefined}
            cursor={onPick ? 'pointer' : 'default'}
          >
            {data.map((d) => (
              <Cell
                key={d.token}
                fill={!d.kept ? p.line : d.token === chosen ? '#ec4899' : d.rank === 0 ? '#7c3aed' : isDark ? '#60a5fa' : '#3b82f6'}
                fillOpacity={d.kept ? 1 : 0.7}
              />
            ))}
            <LabelList dataKey="labelText" position="right" style={{ fill: p.muted, fontSize: 11 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

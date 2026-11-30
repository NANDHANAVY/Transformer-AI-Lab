import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers, Split, Merge, Gauge } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { headColor, attentionDifference, rowEntropy } from '../services/attention.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, Segmented, SimulatedBadge, Takeaways } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import ModelControls from '../components/ui/ModelControls.jsx';
import AttentionHeatmap from '../components/AttentionHeatmap.jsx';
import AttentionDiagram from '../components/AttentionDiagram.jsx';
import VectorStrip from '../components/viz/VectorStrip.jsx';

export default function MultiHeadAttention() {
  const { t } = useTranslation();
  const { tokens, model, settings, selectedLayer, selectedHead, selectHead, compareHead, setCompareHead, selectedToken, selectToken, highlight, setHighlight } = useTransformer();
  const layer = model.layers[Math.min(selectedLayer, model.layers.length - 1)];
  const heads = layer?.heads ?? [];
  const head = heads[Math.min(selectedHead, heads.length - 1)];
  const other = heads[Math.min(compareHead, heads.length - 1)];
  const s = selectedToken;

  const diff = useMemo(() => (head && other ? attentionDifference(head.weights, other.weights) : null), [head, other]);
  const focus = (h) => {
    const rows = h.weights;
    const mean = rows.reduce((acc, r) => acc + rowEntropy(r), 0) / Math.max(rows.length, 1);
    const maxEntropy = Math.log2(Math.max(rows.length, 2));
    return 1 - mean / maxEntropy;
  };
  const label = (j) => tokens[j]?.text.trim() || tokens[j]?.display;

  if (!head) return null;

  return (
    <div className="space-y-6">
      <ModuleHeader id="multiHead" badge={<SimulatedBadge />} />

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Section id="mh-input" title={t('multihead.inputTitle')}>
          <SentenceInput compact />
        </Section>
        <div className="card card-pad">
          <ModelControls show={['numHeads', 'layer', 'causal']} />
        </div>
      </div>

      <Section id="mh-grid" title={t('multihead.gridTitle', { n: heads.length })} description={t('multihead.gridBody')}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {heads.map((h) => {
            const active = h.head === selectedHead;
            const c = headColor(h.head);
            return (
              <li key={h.head}>
                <button
                  type="button"
                  onClick={() => selectHead(h.head)}
                  aria-pressed={active}
                  className={`flex w-full flex-col items-center gap-2 rounded-xl border-2 p-3 transition hover:-translate-y-0.5 ${active ? 'bg-surface-2' : 'border-line'}`}
                  style={{ borderColor: active ? c : undefined }}
                >
                  <span className="flex w-full items-center justify-between text-xs font-bold" style={{ color: c }}>
                    {t('multihead.headLabel', { n: h.head + 1 })}
                    <span className="mono font-normal text-muted">{Math.round(focus(h) * 100)}%</span>
                  </span>
                  <AttentionHeatmap tokens={tokens} weights={h.weights} color={c} causal={settings.causal} compact />
                  <span className="text-center text-xs leading-tight text-muted">{t(`multihead.patterns.${h.pattern}.name`)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">{t('multihead.focusNote')}</p>
      </Section>

      <Section
        id="mh-selected"
        title={t('multihead.selectedTitle', { n: selectedHead + 1, name: t(`multihead.patterns.${head.pattern}.name`) })}
        description={t(`multihead.patterns.${head.pattern}.body`)}
      >
        <div className="grid gap-6 2xl:grid-cols-2">
          <AttentionHeatmap
            tokens={tokens}
            weights={head.weights}
            color={headColor(head.head)}
            pattern={head.pattern}
            causal={settings.causal}
            selectedRow={s}
            highlight={highlight}
            onCellClick={(i, j) => setHighlight({ from: i, to: j })}
          />
          <AttentionDiagram tokens={tokens} head={head} selected={s} onSelect={selectToken} highlight={highlight} color={headColor(head.head)} causal={settings.causal} />
        </div>
      </Section>

      {heads.length > 1 && (
        <Section id="mh-compare" title={t('multihead.compareTitle')} description={t('multihead.compareBody')}>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <Segmented label={t('multihead.headA')} options={heads.map((h) => ({ value: h.head, label: `H${h.head + 1}`, color: headColor(h.head) }))} value={selectedHead} onChange={selectHead} size="sm" />
            <Segmented label={t('multihead.headB')} options={heads.map((h) => ({ value: h.head, label: `H${h.head + 1}`, color: headColor(h.head) }))} value={compareHead} onChange={setCompareHead} size="sm" />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <AttentionHeatmap tokens={tokens} weights={head.weights} color={headColor(head.head)} pattern={head.pattern} causal={settings.causal} title={`H${head.head + 1} · ${t(`multihead.patterns.${head.pattern}.name`)}`} maxCell={22} />
            <AttentionHeatmap tokens={tokens} weights={other.weights} color={headColor(other.head)} pattern={other.pattern} causal={settings.causal} title={`H${other.head + 1} · ${t(`multihead.patterns.${other.pattern}.name`)}`} maxCell={22} />
            <AttentionHeatmap tokens={tokens} weights={diff.diff} color="#ef4444" pattern="diffuse" causal={settings.causal} title={t('multihead.difference')} maxCell={22} />
          </div>
          <p className="mt-4 rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted">
            {t('multihead.differenceSummary', { a: head.head + 1, b: other.head + 1, pct: (diff.mean * 100).toFixed(1) })}
          </p>
        </Section>
      )}

      <Section id="mh-concat" title={t('multihead.concatTitle')} description={t('multihead.concatBody', { token: label(s), d: settings.dModel, h: heads.length, dh: head.dHead })}>
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <div className="space-y-2">
            {heads.map((h) => (
              <div key={h.head} className="flex items-center gap-2">
                <span className="w-10 shrink-0 text-xs font-bold" style={{ color: headColor(h.head) }}>
                  H{h.head + 1}
                </span>
                <VectorStrip values={h.output[s]} cellSize={14} ariaLabel={`H${h.head + 1} output`} />
              </div>
            ))}
          </div>
          <div className="flex flex-col items-center gap-1 text-xs font-semibold text-muted">
            <Merge size={20} className="rotate-90 text-brand lg:rotate-0" aria-hidden="true" />
            {t('multihead.concatProject')}
          </div>
          <VectorStrip label={t('multihead.layerOutput')} values={layer.attentionOutput[s]} cellSize={settings.dModel <= 16 ? 18 : 10} />
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ConceptCard icon={Layers} title={t('multihead.concepts.why.title')}>
          <p>{t('multihead.concepts.why.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Split} title={t('multihead.concepts.split.title')} accent="var(--brand-2)">
          <p>{t('multihead.concepts.split.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Merge} title={t('multihead.concepts.concat.title')} accent="var(--brand-3)">
          <p>{t('multihead.concepts.concat.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Gauge} title={t('multihead.concepts.cost.title')} accent="#ec4899">
          <p>{t('multihead.concepts.cost.body')}</p>
        </ConceptCard>
      </div>

      <Takeaways items={[t('multihead.takeaways.0'), t('multihead.takeaways.1'), t('multihead.takeaways.2')]} />
      <ModuleFooterNav id="multiHead" />
    </div>
  );
}

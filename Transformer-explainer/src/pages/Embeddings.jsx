import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Boxes, Ruler, MapPin, Sigma } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { similarities } from '../services/embedding.js';
import { D_MODEL_OPTIONS } from '../services/transformer.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, Segmented, SimulatedBadge, Takeaways, Toggle } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import TokenDisplay from '../components/TokenDisplay.jsx';
import VectorStrip, { ColorLegend } from '../components/viz/VectorStrip.jsx';
import EmbeddingVisualizer from '../components/EmbeddingVisualizer.jsx';
import PositionalEncodingChart from '../components/viz/PositionalEncodingChart.jsx';
import { maxAbs } from '../components/viz/colors.js';

export default function Embeddings() {
  const { t } = useTranslation();
  const { tokens, model, selectedToken, selectToken, settings, setSetting } = useTransformer();
  const [showRefs, setShowRefs] = useState(true);
  const s = selectedToken;
  const tok = tokens[s];
  const dModel = settings.dModel;
  const scale = useMemo(() => maxAbs(model.input.flat()), [model]);
  const sims = useMemo(() => (tok ? similarities(model.embeddings, s) : []), [model, s, tok]);
  const ranked = tokens
    .map((tk, i) => ({ tk, sim: sims[i] ?? 0 }))
    .filter(({ tk }) => tk.index !== s && tk.kind !== 'space')
    .sort((a, b) => b.sim - a.sim)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <ModuleHeader id="embeddings" badge={<SimulatedBadge />} />

      <Section id="emb-input" title={t('embeddings.inputTitle')}>
        <SentenceInput compact />
        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_280px]">
          <div>
            <div className="label mb-2">{t('common.selectToken')}</div>
            <TokenDisplay tokens={tokens} selected={s} onSelect={selectToken} showIds={false} />
          </div>
          <Segmented label={t('settings.dModel')} options={D_MODEL_OPTIONS.map((d) => ({ value: d, label: String(d) }))} value={dModel} onChange={(v) => setSetting('dModel', v)} size="sm" />
        </div>
      </Section>

      {tok && (
        <Section id="emb-sum" title={t('embeddings.sumTitle', { token: tok.text.trim() || tok.display })} description={t('embeddings.sumBody', { d: dModel })} actions={<ColorLegend negLabel={t('common.negative')} posLabel={t('common.positive')} />}>
          <div className="space-y-4">
            <VectorStrip label={t('embeddings.tokenVector')} values={model.embeddings[s]} maxAbs={scale} showValues={dModel <= 16} cellSize={dModel <= 16 ? 30 : dModel <= 32 ? 18 : 11} />
            <div className="mono text-center text-xl font-bold text-brand" aria-hidden="true">+</div>
            <VectorStrip label={t('embeddings.positionVector', { pos: s })} values={model.positions[s]} maxAbs={scale} showValues={dModel <= 16} cellSize={dModel <= 16 ? 30 : dModel <= 32 ? 18 : 11} />
            <div className="mono text-center text-xl font-bold text-brand" aria-hidden="true">=</div>
            <VectorStrip label={t('embeddings.inputVector')} values={model.input[s]} maxAbs={scale} showValues={dModel <= 16} cellSize={dModel <= 16 ? 30 : dModel <= 32 ? 18 : 11} />
          </div>
        </Section>
      )}

      <Section id="emb-matrix" title={t('embeddings.matrixTitle')} description={t('embeddings.matrixBody', { n: tokens.length, d: dModel })}>
        <div className="scroll-x space-y-1">
          {tokens.map((tk, i) => (
            <button
              key={`${i}-${tk.text}`}
              type="button"
              onClick={() => selectToken(i)}
              className={`grid w-full min-w-max grid-cols-[110px_1fr] items-center gap-3 rounded-lg px-2 py-1 text-left transition ${i === s ? 'bg-brand/10' : 'hover:bg-surface-2'}`}
              aria-pressed={i === s}
            >
              <span className="token-chip mono truncate rounded-md px-1.5 py-0.5 text-xs whitespace-pre" style={{ '--h': tk.hue }}>
                {tk.display}
              </span>
              <VectorStrip values={model.input[i]} maxAbs={scale} cellSize={dModel <= 16 ? 18 : dModel <= 32 ? 11 : 7} ariaLabel={t('embeddings.rowAria', { token: tk.text })} />
            </button>
          ))}
        </div>
      </Section>

      <Section id="emb-space" title={t('embeddings.spaceTitle')} description={t('embeddings.spaceBody')} actions={<Toggle label={t('embeddings.showRefs')} checked={showRefs} onChange={setShowRefs} />}>
        <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
          <EmbeddingVisualizer tokens={tokens} embeddings={model.embeddings} selected={s} onSelect={selectToken} dModel={dModel} showReferences={showRefs} />
          <div>
            <h3 className="mb-1 text-sm font-semibold">{t('embeddings.similarTitle')}</h3>
            <p className="mb-3 text-xs text-muted">{t('embeddings.similarBody', { token: tok?.text.trim() ?? '' })}</p>
            <ul className="space-y-2">
              {ranked.map(({ tk, sim }) => (
                <li key={tk.index}>
                  <button type="button" onClick={() => selectToken(tk.index)} className="w-full text-left">
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="mono font-semibold">{tk.text.trim() || tk.display}</span>
                      <span className="mono text-muted">{sim.toFixed(2)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand to-brand-3 transition-all" style={{ width: `${Math.max(2, ((sim + 1) / 2) * 100)}%` }} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="emb-pe" title={t('embeddings.peTitle')} description={t('embeddings.peBody')}>
        <PositionalEncodingChart dModel={dModel} length={tokens.length} selectedPos={s} />
      </Section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ConceptCard icon={Boxes} title={t('embeddings.concepts.token.title')}>
          <p>{t('embeddings.concepts.token.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Sigma} title={t('embeddings.concepts.vector.title')} accent="var(--brand-2)">
          <p>{t('embeddings.concepts.vector.body')}</p>
        </ConceptCard>
        <ConceptCard icon={MapPin} title={t('embeddings.concepts.position.title')} accent="var(--brand-3)">
          <p>{t('embeddings.concepts.position.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Ruler} title={t('embeddings.concepts.dimensions.title')} accent="#ec4899">
          <p>{t('embeddings.concepts.dimensions.body')}</p>
        </ConceptCard>
      </div>

      <Takeaways items={[t('embeddings.takeaways.0'), t('embeddings.takeaways.1'), t('embeddings.takeaways.2')]} />
      <ModuleFooterNav id="embeddings" />
    </div>
  );
}

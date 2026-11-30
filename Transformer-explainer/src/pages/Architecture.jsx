import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Pause, ArrowRight, RotateCcw } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { headColor } from '../services/attention.js';
import { VOCAB_SIZE } from '../services/tokenizer.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { Segmented, SimulatedBadge, Stat, Takeaways } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import ArchitectureDiagram, { ARCHITECTURES } from '../components/viz/ArchitectureDiagram.jsx';
import TokenDisplay from '../components/TokenDisplay.jsx';
import VectorStrip from '../components/viz/VectorStrip.jsx';
import AttentionHeatmap from '../components/AttentionHeatmap.jsx';

const CONCEPT_LINKS = {
  tokenizer: '/learn/tokenization',
  embedding: '/learn/embeddings',
  positional: '/learn/embeddings',
  attention: '/learn/self-attention',
  crossAttention: '/learn/multi-head-attention',
  ffn: '/learn/feed-forward',
  linear: '/learn/prediction',
  softmax: '/learn/prediction',
  output: '/learn/prediction',
};

/** What the learner's own sentence looks like at a given stage of the decoder-only model. */
function LiveData({ concept }) {
  const { t } = useTranslation();
  const { inputText, tokens, model, prediction, selectedToken, settings } = useTransformer();
  const n = tokens.length;
  const d = settings.dModel;
  const s = selectedToken;
  const layer = model.layers[0];
  const shape = (rows, cols) => <span className="mono rounded bg-surface-2 px-1.5 py-0.5 text-xs text-brand">[{rows} × {cols}]</span>;
  if (!n) return <p className="text-sm text-muted">{t('errors.emptyInput')}</p>;

  switch (concept) {
    case 'input':
      return <p className="rounded-lg bg-surface-2 p-3 text-sm">“{inputText}”</p>;
    case 'tokenizer':
      return <TokenDisplay tokens={tokens} size="sm" />;
    case 'embedding':
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted">{t('architecture.live.shape')} {shape(n, d)}</p>
          <VectorStrip label={tokens[s].text.trim()} values={model.embeddings[s]} cellSize={12} />
        </div>
      );
    case 'positional':
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted">{t('architecture.live.shape')} {shape(n, d)}</p>
          <VectorStrip label={`PE(${s})`} values={model.positions[s]} cellSize={12} />
        </div>
      );
    case 'attention':
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted">{t('architecture.live.attention', { h: settings.numHeads, n })}</p>
          <AttentionHeatmap tokens={tokens} weights={layer.heads[0].weights} color={headColor(0)} causal={settings.causal} compact />
        </div>
      );
    case 'addnorm':
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted">{t('architecture.live.addnorm')}</p>
          <VectorStrip label="LayerNorm(x + Attention(x))" values={layer.norm1[s]} cellSize={12} />
        </div>
      );
    case 'ffn':
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted">{t('architecture.live.ffn', { d, h: settings.mlpHidden })}</p>
          <VectorStrip label="MLP(x)" values={layer.mlp[s].out} cellSize={12} />
        </div>
      );
    case 'linear':
      return (
        <div className="space-y-1.5">
          <p className="text-xs text-muted">{t('architecture.live.linear', { d, v: VOCAB_SIZE.toLocaleString() })}</p>
          {prediction.distribution.slice(0, 4).map((c) => (
            <div key={c.token} className="mono flex justify-between text-xs">
              <span>{c.token.replace(/ /g, '·')}</span>
              <span className="text-muted">logit {c.logit.toFixed(2)}</span>
            </div>
          ))}
        </div>
      );
    case 'softmax':
    case 'output':
      return (
        <div className="space-y-1.5">
          {prediction.distribution.slice(0, 4).map((c) => (
            <div key={c.token} className="grid grid-cols-[80px_1fr_44px] items-center gap-2 text-xs">
              <span className="mono truncate">{c.token.replace(/ /g, '·')}</span>
              <span className="h-2.5 rounded-full bg-surface-2">
                <span className="block h-full rounded-full bg-gradient-to-r from-brand to-brand-3" style={{ width: `${c.finalProb * 100}%` }} />
              </span>
              <span className="mono text-right">{(c.finalProb * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      );
    default:
      return null;
  }
}

export default function Architecture() {
  const { t } = useTranslation();
  const { motionEnabled } = useTheme();
  const { settings, model } = useTransformer();
  const [variant, setVariant] = useState('decoder');
  const [selected, setSelected] = useState({ id: 'attention', concept: 'attention' });
  const [playIndex, setPlayIndex] = useState(null);
  const order = ARCHITECTURES[variant].order;
  const blocks = ARCHITECTURES[variant].blocks;

  useEffect(() => {
    if (playIndex === null) return undefined;
    const id = setTimeout(() => {
      if (playIndex >= order.length - 1) setPlayIndex(null);
      else setPlayIndex(playIndex + 1);
    }, motionEnabled ? 1500 : 900);
    return () => clearTimeout(id);
  }, [playIndex, order.length, motionEnabled]);

  const activeId = playIndex !== null ? order[playIndex] : null;
  const shownId = activeId ?? selected.id;
  const concept = blocks.find((b) => b.id === shownId)?.concept ?? selected.concept;
  const totalParams = model.paramsPerLayer * settings.numLayers;

  return (
    <div className="space-y-6">
      <ModuleHeader id="architecture" badge={<SimulatedBadge />} />

      <Section id="arch-input" title={t('architecture.inputTitle')}>
        <SentenceInput compact />
      </Section>

      <Section
        id="arch-diagram"
        title={t('architecture.diagramTitle')}
        description={t('architecture.diagramBody')}
        actions={
          <>
            <Segmented
              options={[
                { value: 'decoder', label: t('architecture.variants.decoder') },
                { value: 'encdec', label: t('architecture.variants.encdec') },
              ]}
              value={variant}
              onChange={(v) => {
                setVariant(v);
                setPlayIndex(null);
                setSelected(v === 'decoder' ? { id: 'attention', concept: 'attention' } : { id: 'dec-cross', concept: 'crossAttention' });
              }}
              size="sm"
            />
            <button type="button" className="btn btn-primary" onClick={() => setPlayIndex(playIndex === null ? 0 : null)}>
              {playIndex === null ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              {playIndex === null ? t('architecture.playFlow') : t('common.pause')}
            </button>
          </>
        }
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <ArchitectureDiagram
            variant={variant}
            selectedId={selected.id}
            activeId={activeId}
            numLayers={settings.numLayers}
            onSelect={(id, c) => {
              setPlayIndex(null);
              setSelected({ id, concept: c });
            }}
          />
          <div className="lg:sticky lg:top-24 lg:self-start">
            <AnimatePresence mode="wait">
              <motion.div key={concept + shownId} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="space-y-4 rounded-2xl border border-brand/30 bg-brand/5 p-5" aria-live="polite">
                {playIndex !== null && (
                  <div className="flex items-center justify-between text-xs font-semibold text-brand">
                    <span className="mono">{t('common.stepOf', { step: playIndex + 1, total: order.length })}</span>
                    <button type="button" className="btn btn-ghost min-h-7 px-2 text-xs" onClick={() => setPlayIndex(0)}>
                      <RotateCcw size={12} aria-hidden="true" />
                      {t('common.restart')}
                    </button>
                  </div>
                )}
                <h3 className="text-xl font-semibold">{t(`architecture.concepts.${concept}.title`)}</h3>
                <p className="text-sm leading-relaxed text-muted">{t(`architecture.concepts.${concept}.body`)}</p>
                {variant === 'decoder' && (
                  <div className="rounded-xl border border-line bg-surface p-3">
                    <div className="label mb-2">{t('architecture.live.title')}</div>
                    <LiveData concept={concept} />
                  </div>
                )}
                {CONCEPT_LINKS[concept] && (
                  <Link to={CONCEPT_LINKS[concept]} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    {t('architecture.learnMore')}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Section>

      <Section id="arch-size" title={t('architecture.sizeTitle')} description={t('architecture.sizeBody')}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label={t('settings.numLayers')} value={settings.numLayers} />
          <Stat label={t('settings.numHeads')} value={settings.numHeads} accent="text-brand-2" />
          <Stat label="d_model" value={settings.dModel} accent="text-brand-3" />
          <Stat label={t('architecture.paramsPerLayer')} value={model.paramsPerLayer.toLocaleString()} accent="text-ink" />
          <Stat label={t('architecture.totalParams')} value={totalParams.toLocaleString()} accent="text-ink" />
        </div>
        <div className="scroll-x mt-4">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="p-2">{t('architecture.models.model')}</th>
                <th className="p-2">{t('settings.numLayers')}</th>
                <th className="p-2">{t('settings.numHeads')}</th>
                <th className="p-2">d_model</th>
                <th className="p-2">{t('architecture.models.params')}</th>
              </tr>
            </thead>
            <tbody className="mono">
              <tr className="border-t border-line bg-brand/5">
                <td className="p-2 font-sans font-semibold">{t('architecture.models.yours')}</td>
                <td className="p-2">{settings.numLayers}</td>
                <td className="p-2">{settings.numHeads}</td>
                <td className="p-2">{settings.dModel}</td>
                <td className="p-2">{totalParams.toLocaleString()}</td>
              </tr>
              {[
                ['Original Transformer (base, 2017)', 6, 8, 512, '65M'],
                ['GPT-2 small (2019)', 12, 12, 768, '124M'],
                ['GPT-2 XL (2019)', 48, 25, 1600, '1.5B'],
                ['GPT-3 (2020)', 96, 96, 12288, '175B'],
              ].map(([name, l, h, dm, p]) => (
                <tr key={name} className="border-t border-line">
                  <td className="p-2 font-sans">{name}</td>
                  <td className="p-2">{l}</td>
                  <td className="p-2">{h}</td>
                  <td className="p-2">{dm}</td>
                  <td className="p-2">{p}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Takeaways items={[t('architecture.takeaways.0'), t('architecture.takeaways.1'), t('architecture.takeaways.2')]} />
      <ModuleFooterNav id="architecture" />
    </div>
  );
}

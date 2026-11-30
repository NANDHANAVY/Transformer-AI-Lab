import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Pause, ChevronLeft, ChevronRight, Search, KeyRound, Package, EyeOff } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { useAttention } from '../hooks/useAttention.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { headColor } from '../services/attention.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, SimulatedBadge, Takeaways, Toggle } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import ModelControls from '../components/ui/ModelControls.jsx';
import TokenDisplay from '../components/TokenDisplay.jsx';
import AttentionDiagram from '../components/AttentionDiagram.jsx';
import AttentionHeatmap from '../components/AttentionHeatmap.jsx';
import VectorStrip from '../components/viz/VectorStrip.jsx';

const ATTENTION_STEPS = ['tokens', 'embeddings', 'qkv', 'scores', 'softmax', 'weighted', 'context'];

/** Live numbers for the selected token at the current walkthrough step. */
function StepDetail({ step, tokens, row, headData, layerInput, s, causal }) {
  const { t } = useTranslation();
  const label = (j) => tokens[j].text.trim() || tokens[j].display;
  const visible = tokens.map((_, j) => j).filter((j) => !(causal && j > s));
  switch (ATTENTION_STEPS[step]) {
    case 'tokens':
      return <TokenDisplay tokens={tokens} selected={s} size="sm" />;
    case 'embeddings':
      return <VectorStrip label={t('attention.detail.inputVector', { token: label(s) })} values={layerInput[s]} cellSize={14} />;
    case 'qkv':
      return (
        <div className="space-y-3">
          <VectorStrip label={`Q (${label(s)})`} values={row.query} cellSize={18} showValues={row.query.length <= 8} />
          <VectorStrip label={`K (${label(s)})`} values={row.keys[s]} cellSize={18} showValues={row.query.length <= 8} />
          <VectorStrip label={`V (${label(s)})`} values={row.values[s]} cellSize={18} showValues={row.query.length <= 8} />
        </div>
      );
    case 'scores':
      return (
        <div className="scroll-x max-h-64 overflow-y-auto">
          <table className="mono w-full text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="p-1.5">{t('attention.detail.key')}</th>
                <th className="p-1.5">α·q·k/√d</th>
                <th className="p-1.5">+ {t('attention.patternBias')}</th>
                <th className="p-1.5">= {t('attention.detail.score')}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((j) => (
                <tr key={j} className="border-t border-line">
                  <td className="p-1.5 font-semibold text-ink">{label(j)}</td>
                  <td className="p-1.5">{(row.raw[j] * headData.alpha).toFixed(2)}</td>
                  <td className="p-1.5">{row.bias[j].toFixed(2)}</td>
                  <td className="p-1.5 font-bold text-brand">{row.scores[j].toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'softmax':
      return (
        <ul className="max-h-64 space-y-1.5 overflow-y-auto">
          {visible.map((j) => (
            <li key={j} className="grid grid-cols-[90px_1fr_52px] items-center gap-2 text-xs">
              <span className="mono truncate font-semibold">{label(j)}</span>
              <span className="h-3 rounded-full bg-surface-2">
                <span className="block h-full rounded-full bg-gradient-to-r from-brand to-brand-2 transition-all" style={{ width: `${row.weights[j] * 100}%` }} />
              </span>
              <span className="mono text-right">{(row.weights[j] * 100).toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      );
    case 'weighted':
      return (
        <div className="space-y-2">
          {visible
            .filter((j) => row.weights[j] > 0.04)
            .sort((a, b) => row.weights[b] - row.weights[a])
            .slice(0, 4)
            .map((j) => (
              <VectorStrip key={j} label={`${(row.weights[j] * 100).toFixed(0)}% × V(${label(j)})`} values={row.values[j].map((v) => v * row.weights[j])} cellSize={16} />
            ))}
          <VectorStrip label={t('attention.detail.sum')} values={row.output} cellSize={16} />
        </div>
      );
    default:
      return (
        <div className="space-y-2">
          <VectorStrip label={t('attention.detail.contextVector', { token: label(s) })} values={row.output} cellSize={20} showValues={row.output.length <= 8} />
          <p className="text-xs text-muted">{t('attention.detail.contextNote')}</p>
        </div>
      );
  }
}

export default function SelfAttention() {
  const { t } = useTranslation();
  const { motionEnabled } = useTheme();
  const { tokens, model, selectedToken, selectToken, selectedHead, settings, highlight, setHighlight, selectedLayer } = useTransformer();
  const { headData, row } = useAttention();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const [showValues, setShowValues] = useState(false);
  const color = headColor(selectedHead);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      setStep((st) => {
        if (st >= ATTENTION_STEPS.length - 1) {
          setPlaying(false);
          return st;
        }
        return st + 1;
      });
    }, motionEnabled ? 2600 : 1500);
    return () => clearInterval(id);
  }, [playing, motionEnabled]);

  const startPlay = () => {
    setShowAll(false);
    if (step >= ATTENTION_STEPS.length - 1) setStep(0);
    setPlaying((p) => !p);
  };

  const s = selectedToken;
  const layerInput = model.layers[selectedLayer]?.input ?? model.input;

  return (
    <div className="space-y-6">
      <ModuleHeader id="selfAttention" badge={<SimulatedBadge />} />

      <Section id="sa-input" title={t('attention.inputTitle')}>
        <SentenceInput compact />
      </Section>

      <Section
        id="sa-walkthrough"
        title={t('attention.walkthroughTitle')}
        description={t('attention.walkthroughBody')}
        actions={
          <>
            <button type="button" className="btn btn-primary" onClick={startPlay}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {playing ? t('common.pause') : t('common.play')}
            </button>
            <Toggle label={t('attention.showAll')} checked={showAll} onChange={(v) => { setShowAll(v); setPlaying(false); }} />
          </>
        }
      >
        <ol className="scroll-x mb-4 flex gap-1.5 pb-1">
          {ATTENTION_STEPS.map((k, i) => (
            <li key={k} className="shrink-0">
              <button
                type="button"
                onClick={() => { setStep(i); setShowAll(false); setPlaying(false); }}
                aria-current={!showAll && step === i ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  !showAll && step === i ? 'border-brand bg-brand text-white' : i < step && !showAll ? 'border-brand/40 bg-brand/10 text-brand' : 'border-line text-muted hover:text-ink'
                }`}
              >
                <span className="mono">{i + 1}</span>
                {t(`attention.steps.${k}.title`)}
              </button>
            </li>
          ))}
        </ol>

        <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-3">
            <AttentionDiagram
              tokens={tokens}
              head={headData}
              selected={s}
              onSelect={selectToken}
              highlight={highlight}
              color={color}
              causal={settings.causal}
              phase={showAll ? null : step}
            />
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-brand/30 bg-brand/5 p-4" aria-live="polite">
              <div className="mb-1 flex items-center justify-between">
                <span className="mono text-xs font-bold text-brand">
                  {t('common.stepOf', { step: step + 1, total: ATTENTION_STEPS.length })}
                </span>
                <div className="flex gap-1">
                  <button type="button" className="btn btn-ghost min-h-8 px-1.5" onClick={() => { setShowAll(false); setStep((x) => Math.max(0, x - 1)); }} aria-label={t('common.previous')} disabled={step === 0}>
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button type="button" className="btn btn-ghost min-h-8 px-1.5" onClick={() => { setShowAll(false); setStep((x) => Math.min(ATTENTION_STEPS.length - 1, x + 1)); }} aria-label={t('common.next')} disabled={step === ATTENTION_STEPS.length - 1}>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <h3 className="font-semibold">{t(`attention.steps.${ATTENTION_STEPS[step]}.title`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{t(`attention.steps.${ATTENTION_STEPS[step]}.body`)}</p>
            </div>
            {row && headData && (
              <div className="rounded-xl border border-line p-4">
                <StepDetail step={step} tokens={tokens} row={row} headData={headData} layerInput={layerInput} s={s} causal={settings.causal} />
              </div>
            )}
          </div>
        </div>
      </Section>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Section
          id="sa-heatmap"
          title={t('attention.heatmapTitle')}
          description={t('attention.heatmapBody')}
          actions={<Toggle label={t('attention.showValues')} checked={showValues} onChange={setShowValues} />}
        >
          {headData && (
            <AttentionHeatmap
              tokens={tokens}
              weights={headData.weights}
              color={color}
              pattern={headData.pattern}
              causal={settings.causal}
              selectedRow={s}
              highlight={highlight}
              onCellClick={(i, j) => setHighlight({ from: i, to: j })}
              showValues={showValues}
            />
          )}
          {headData && (
            <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
              <span className="font-semibold" style={{ color }}>
                {t('multihead.headLabel', { n: selectedHead + 1 })}: {t(`multihead.patterns.${headData.pattern}.name`)}
              </span>{' '}
              — {t(`multihead.patterns.${headData.pattern}.body`)}
            </p>
          )}
        </Section>
        <div className="card card-pad">
          <ModelControls show={['layer', 'head', 'causal', 'dModel']} />
        </div>
      </div>

      <Section id="sa-formula" title={t('attention.formulaTitle')}>
        <div className="mono overflow-x-auto rounded-xl bg-surface-2 p-4 text-center text-base sm:text-lg">
          Attention(Q, K, V) = softmax( Q·Kᵀ / √d<sub>k</sub> ) · V
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t('attention.formulaBody')}</p>
        <p className="mt-2 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-xs text-muted">{t('attention.simulationNote')}</p>
      </Section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ConceptCard icon={Search} title={t('attention.concepts.query.title')}>
          <p>{t('attention.concepts.query.body')}</p>
        </ConceptCard>
        <ConceptCard icon={KeyRound} title={t('attention.concepts.key.title')} accent="var(--brand-2)">
          <p>{t('attention.concepts.key.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Package} title={t('attention.concepts.value.title')} accent="var(--brand-3)">
          <p>{t('attention.concepts.value.body')}</p>
        </ConceptCard>
        <ConceptCard icon={EyeOff} title={t('attention.concepts.mask.title')} accent="#ec4899">
          <p>{t('attention.concepts.mask.body')}</p>
        </ConceptCard>
      </div>

      <Takeaways items={[t('attention.takeaways.0'), t('attention.takeaways.1'), t('attention.takeaways.2')]} />
      <ModuleFooterNav id="selfAttention" />
    </div>
  );
}

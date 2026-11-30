import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, Scissors, Boxes, ScanEye, Layers, ChartColumn } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { useAttention } from '../hooks/useAttention.js';
import { headColor } from '../services/attention.js';
import { tokenStats } from '../services/tokenizer.js';
import { displayText } from '../services/tokenizer.js';
import { ModuleHeader, ModuleFooterNav } from '../components/ui/ModuleLayout.jsx';
import { SimulatedBadge, Stat, Tabs } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import ModelControls from '../components/ui/ModelControls.jsx';
import TokenDisplay from '../components/TokenDisplay.jsx';
import EmbeddingVisualizer from '../components/EmbeddingVisualizer.jsx';
import VectorStrip from '../components/viz/VectorStrip.jsx';
import AttentionDiagram from '../components/AttentionDiagram.jsx';
import AttentionHeatmap from '../components/AttentionHeatmap.jsx';
import ProbabilityChart from '../components/ProbabilityChart.jsx';

export default function Playground() {
  const { t } = useTranslation();
  const ctx = useTransformer();
  const { inputText, tokens, model, prediction, settings, selectedToken, selectToken, selectedHead, selectHead, highlight, setHighlight, resetPlayground, appendToken } = ctx;
  const { headData } = useAttention();
  const [tab, setTab] = useState('attention');
  const stats = tokenStats(inputText, tokens);
  const layer = model.layers[Math.min(ctx.selectedLayer, model.layers.length - 1)];
  const top = prediction.distribution[0];

  const tabs = [
    { id: 'tokens', label: t('playground.tabs.tokens'), icon: Scissors },
    { id: 'embeddings', label: t('playground.tabs.embeddings'), icon: Boxes },
    { id: 'attention', label: t('playground.tabs.attention'), icon: ScanEye },
    { id: 'heads', label: t('playground.tabs.heads'), icon: Layers },
    { id: 'prediction', label: t('playground.tabs.prediction'), icon: ChartColumn },
  ];

  return (
    <div className="space-y-6">
      <ModuleHeader id="playground" badge={<SimulatedBadge />} />

      <section className="card card-pad" aria-label={t('input.label')}>
        <SentenceInput />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <TokenDisplay tokens={tokens} selected={selectedToken} onSelect={selectToken} showIds={false} size="sm" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
          <span className="chip">{t('tokenization.stats.tokens')}: {stats.tokens}</span>
          <span className="chip">{t('tokenization.stats.characters')}: {stats.characters}</span>
          {top && (
            <button type="button" className="chip border-brand/40 text-brand hover:bg-brand/10" onClick={() => appendToken(top.token)} title={t('prediction.append')}>
              {t('home.nextGuess')}: <span className="mono font-bold">{displayText(top.token)}</span> {(top.finalProb * 100).toFixed(0)}% +
            </button>
          )}
          <button type="button" className="btn btn-ghost ml-auto" onClick={resetPlayground}>
            <RotateCcw size={15} aria-hidden="true" />
            {t('playground.resetAll')}
          </button>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="card card-pad h-fit xl:sticky xl:top-24" aria-label={t('settings.title')}>
          <ModelControls show={['dModel', 'numLayers', 'numHeads', 'layer', 'head', 'causal', 'mlpHidden', 'activation', 'temperature', 'topK', 'topP']} />
        </aside>

        <div className="min-w-0 space-y-4">
          <Tabs tabs={tabs} value={tab} onChange={setTab} label={t('playground.tabsLabel')} />
          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="card card-pad">
            {tab === 'tokens' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Stat label={t('tokenization.stats.tokens')} value={stats.tokens} />
                  <Stat label={t('tokenization.stats.characters')} value={stats.characters} accent="text-brand-2" />
                  <Stat label={t('tokenization.stats.words')} value={stats.words} accent="text-brand-3" />
                  <Stat label={t('tokenization.stats.ratio')} value={stats.charsPerToken.toFixed(2)} accent="text-ink" />
                </div>
                <TokenDisplay tokens={tokens} selected={selectedToken} onSelect={selectToken} size="lg" />
              </div>
            )}
            {tab === 'embeddings' && tokens.length > 0 && (
              <div className="space-y-5">
                <div className="grid gap-3">
                  <VectorStrip label={t('embeddings.tokenVector')} values={model.embeddings[selectedToken]} cellSize={settings.dModel <= 32 ? 16 : 9} />
                  <VectorStrip label={t('embeddings.positionVector', { pos: selectedToken })} values={model.positions[selectedToken]} cellSize={settings.dModel <= 32 ? 16 : 9} />
                  <VectorStrip label={t('embeddings.inputVector')} values={model.input[selectedToken]} cellSize={settings.dModel <= 32 ? 16 : 9} />
                </div>
                <EmbeddingVisualizer tokens={tokens} embeddings={model.embeddings} selected={selectedToken} onSelect={selectToken} dModel={settings.dModel} />
              </div>
            )}
            {tab === 'attention' && headData && (
              <div className="space-y-6">
                <AttentionDiagram tokens={tokens} head={headData} selected={selectedToken} onSelect={selectToken} highlight={highlight} color={headColor(selectedHead)} causal={settings.causal} />
                <AttentionHeatmap
                  tokens={tokens}
                  weights={headData.weights}
                  color={headColor(selectedHead)}
                  pattern={headData.pattern}
                  causal={settings.causal}
                  selectedRow={selectedToken}
                  highlight={highlight}
                  onCellClick={(i, j) => setHighlight({ from: i, to: j })}
                />
              </div>
            )}
            {tab === 'heads' && layer && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {layer.heads.map((h) => (
                  <li key={h.head}>
                    <button
                      type="button"
                      onClick={() => {
                        selectHead(h.head);
                        setTab('attention');
                      }}
                      className="flex w-full flex-col items-center gap-2 rounded-xl border-2 p-3 transition hover:-translate-y-0.5"
                      style={{ borderColor: h.head === selectedHead ? headColor(h.head) : 'var(--line)' }}
                    >
                      <span className="text-xs font-bold" style={{ color: headColor(h.head) }}>
                        {t('multihead.headLabel', { n: h.head + 1 })}
                      </span>
                      <AttentionHeatmap tokens={tokens} weights={h.weights} color={headColor(h.head)} causal={settings.causal} compact />
                      <span className="text-center text-xs text-muted">{t(`multihead.patterns.${h.pattern}.name`)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {tab === 'prediction' && <ProbabilityChart distribution={prediction.distribution} onPick={(d) => appendToken(d.token)} />}
            {tab === 'prediction' && <p className="mt-2 text-xs text-muted">{t('playground.predictionHint')}</p>}
          </div>
        </div>
      </div>

      <ModuleFooterNav id="playground" />
    </div>
  );
}

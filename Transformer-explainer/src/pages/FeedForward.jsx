import { useTranslation } from 'react-i18next';
import { Network, Activity, Maximize2, Minimize2, Zap, Waves } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { mlpParamCount } from '../services/mlp.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, SimulatedBadge, Stat, Takeaways } from '../components/ui/Controls.jsx';
import ModelControls from '../components/ui/ModelControls.jsx';
import TokenDisplay from '../components/TokenDisplay.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import NeuralNetworkDiagram from '../components/NeuralNetworkDiagram.jsx';
import ActivationChart from '../components/viz/ActivationChart.jsx';
import VectorStrip from '../components/viz/VectorStrip.jsx';

export default function FeedForward() {
  const { t } = useTranslation();
  const { tokens, model, settings, selectedLayer, selectedToken, selectToken } = useTransformer();
  const layer = model.layers[Math.min(selectedLayer, model.layers.length - 1)];
  const s = selectedToken;
  const mlp = layer?.mlp[s];
  if (!layer || !mlp) {
    return (
      <div className="space-y-6">
        <ModuleHeader id="feedForward" badge={<SimulatedBadge />} />
        <Section id="ffn-input" title={t('ffn.inputTitle')}>
          <SentenceInput compact />
        </Section>
      </div>
    );
  }
  const x = layer.norm1[s];
  const active = mlp.post.filter((v) => Math.abs(v) > 1e-3).length;
  const label = tokens[s]?.text.trim() || tokens[s]?.display;

  return (
    <div className="space-y-6">
      <ModuleHeader id="feedForward" badge={<SimulatedBadge />} />

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Section id="ffn-input" title={t('ffn.inputTitle')} description={t('ffn.inputBody')}>
          <SentenceInput compact />
          <div className="mt-4">
            <div className="label mb-2">{t('common.selectToken')}</div>
            <TokenDisplay tokens={tokens} selected={s} onSelect={selectToken} showIds={false} size="sm" />
          </div>
        </Section>
        <div className="card card-pad">
          <ModelControls show={['mlpHidden', 'activation', 'layer', 'dModel']} />
        </div>
      </div>

      <Section id="ffn-diagram" title={t('ffn.diagramTitle', { token: label })} description={t('ffn.diagramBody')}>
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t('ffn.stats.input')} value={settings.dModel} />
          <Stat label={t('ffn.stats.hidden')} value={settings.mlpHidden} accent="text-brand-2" />
          <Stat label={t('ffn.stats.ratio')} value={`${(settings.mlpHidden / settings.dModel).toFixed(1)}×`} accent="text-brand-3" />
          <Stat label={t('ffn.stats.params')} value={mlpParamCount(settings.dModel, settings.mlpHidden).toLocaleString()} accent="text-ink" />
        </div>
        <NeuralNetworkDiagram input={x} pre={mlp.pre} post={mlp.post} out={mlp.out} weights={layer.mlpWeights} activation={settings.activation} />
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section id="ffn-activation" title={t('ffn.activationTitle', { name: settings.activation.toUpperCase() })} description={t(`ffn.activations.${settings.activation}`)}>
          <ActivationChart activation={settings.activation} preValues={mlp.pre} />
          <p className="mt-2 text-sm text-muted">{t('ffn.activeNeurons', { active, total: mlp.post.length })}</p>
        </Section>
        <Section id="ffn-steps" title={t('ffn.stepsTitle')}>
          <ol className="space-y-4">
            <li>
              <h3 className="text-sm font-semibold">1. {t('ffn.steps.expand', { d: settings.dModel, h: settings.mlpHidden })}</h3>
              <VectorStrip values={mlp.pre} cellSize={settings.mlpHidden > 32 ? 7 : 12} ariaLabel={t('ffn.pre')} />
            </li>
            <li>
              <h3 className="text-sm font-semibold">2. {t('ffn.steps.activate', { name: settings.activation.toUpperCase() })}</h3>
              <VectorStrip values={mlp.post} cellSize={settings.mlpHidden > 32 ? 7 : 12} ariaLabel={t('ffn.post')} />
            </li>
            <li>
              <h3 className="text-sm font-semibold">3. {t('ffn.steps.project', { d: settings.dModel })}</h3>
              <VectorStrip values={mlp.out} cellSize={settings.dModel > 32 ? 7 : 14} ariaLabel={t('ffn.outputLayer', { n: settings.dModel })} />
            </li>
            <li>
              <h3 className="text-sm font-semibold">4. {t('ffn.steps.residual')}</h3>
              <VectorStrip values={layer.output[s]} cellSize={settings.dModel > 32 ? 7 : 14} ariaLabel={t('ffn.steps.residual')} />
            </li>
          </ol>
        </Section>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ConceptCard icon={Network} title={t('ffn.concepts.linear.title')}>
          <p>{t('ffn.concepts.linear.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Activity} title={t('ffn.concepts.activation.title')} accent="var(--brand-2)">
          <p>{t('ffn.concepts.activation.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Zap} title={t('ffn.concepts.relu.title')} accent="#f59e0b">
          <p>{t('ffn.concepts.relu.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Waves} title={t('ffn.concepts.gelu.title')} accent="#8b5cf6">
          <p>{t('ffn.concepts.gelu.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Maximize2} title={t('ffn.concepts.hidden.title')} accent="var(--brand-3)">
          <p>{t('ffn.concepts.hidden.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Minimize2} title={t('ffn.concepts.projection.title')} accent="#ec4899">
          <p>{t('ffn.concepts.projection.body')}</p>
        </ConceptCard>
      </div>

      <Takeaways items={[t('ffn.takeaways.0'), t('ffn.takeaways.1'), t('ffn.takeaways.2')]} />
      <ModuleFooterNav id="feedForward" />
    </div>
  );
}

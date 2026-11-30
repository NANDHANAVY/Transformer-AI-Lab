import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import { useTransformer } from '../../hooks/useTransformer.js';
import { LIMITS, D_MODEL_OPTIONS } from '../../services/transformer.js';
import { headColor } from '../../services/attention.js';
import { Segmented, Slider, Toggle } from './Controls.jsx';

/**
 * Shared settings panel. `show` picks which controls appear, so modules only expose what they teach.
 * Every change goes to the central store and immediately re-runs the model everywhere.
 */
export default function ModelControls({ show = ['dModel', 'numHeads', 'numLayers', 'causal'], title }) {
  const { t } = useTranslation();
  const { settings, setSetting, resetSettings, selectedLayer, selectLayer, selectedHead, selectHead } = useTransformer();
  const has = (k) => show.includes(k);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title ?? t('settings.title')}</h3>
        <button type="button" className="btn btn-ghost min-h-8 px-2 text-xs" onClick={resetSettings}>
          <RotateCcw size={13} aria-hidden="true" />
          {t('settings.reset')}
        </button>
      </div>
      {has('dModel') && (
        <Segmented
          label={t('settings.dModel')}
          options={D_MODEL_OPTIONS.map((d) => ({ value: d, label: String(d) }))}
          value={settings.dModel}
          onChange={(v) => setSetting('dModel', v)}
          size="sm"
        />
      )}
      {has('numHeads') && (
        <Slider label={t('settings.numHeads')} hint={t('settings.numHeadsHint')} min={LIMITS.numHeads[0]} max={LIMITS.numHeads[1]} value={settings.numHeads} onChange={(v) => setSetting('numHeads', v)} />
      )}
      {has('numLayers') && (
        <Slider label={t('settings.numLayers')} hint={t('settings.numLayersHint')} min={LIMITS.numLayers[0]} max={LIMITS.numLayers[1]} value={settings.numLayers} onChange={(v) => setSetting('numLayers', v)} />
      )}
      {has('layer') && settings.numLayers > 1 && (
        <Segmented
          label={t('settings.viewLayer')}
          options={Array.from({ length: settings.numLayers }, (_, l) => ({ value: l, label: `L${l + 1}` }))}
          value={selectedLayer}
          onChange={selectLayer}
          size="sm"
        />
      )}
      {has('head') && (
        <Segmented
          label={t('settings.viewHead')}
          options={Array.from({ length: settings.numHeads }, (_, h) => ({ value: h, label: `H${h + 1}`, color: headColor(h) }))}
          value={selectedHead}
          onChange={selectHead}
          size="sm"
        />
      )}
      {has('causal') && <Toggle label={t('settings.causal')} hint={t('settings.causalHint')} checked={settings.causal} onChange={(v) => setSetting('causal', v)} />}
      {has('mlpHidden') && (
        <Slider label={t('settings.mlpHidden')} hint={t('settings.mlpHiddenHint')} min={LIMITS.mlpHidden[0]} max={LIMITS.mlpHidden[1]} value={settings.mlpHidden} onChange={(v) => setSetting('mlpHidden', v)} />
      )}
      {has('activation') && (
        <Segmented
          label={t('settings.activation')}
          options={['relu', 'gelu', 'silu', 'tanh'].map((a) => ({ value: a, label: a.toUpperCase() }))}
          value={settings.activation}
          onChange={(v) => setSetting('activation', v)}
          size="sm"
        />
      )}
      {has('temperature') && (
        <Slider label={t('settings.temperature')} hint={t('settings.temperatureHint')} min={LIMITS.temperature[0]} max={LIMITS.temperature[1]} step={0.05} value={settings.temperature} onChange={(v) => setSetting('temperature', v)} format={(v) => v.toFixed(2)} />
      )}
      {has('topK') && <Slider label={t('settings.topK')} hint={t('settings.topKHint')} min={LIMITS.topK[0]} max={LIMITS.topK[1]} value={settings.topK} onChange={(v) => setSetting('topK', v)} />}
      {has('topP') && (
        <Slider label={t('settings.topP')} hint={t('settings.topPHint')} min={LIMITS.topP[0]} max={LIMITS.topP[1]} step={0.05} value={settings.topP} onChange={(v) => setSetting('topP', v)} format={(v) => v.toFixed(2)} />
      )}
    </div>
  );
}

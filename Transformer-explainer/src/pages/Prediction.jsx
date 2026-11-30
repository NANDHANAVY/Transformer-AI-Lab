import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dices, Target, Plus, Wand2, Trash2, Thermometer, Filter, Sigma, ListOrdered } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { predictNext, sampleToken, greedyToken } from '../services/prediction.js';
import { displayText } from '../services/tokenizer.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, Segmented, SimulatedBadge, Stat, Takeaways } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import ModelControls from '../components/ui/ModelControls.jsx';
import ProbabilityChart from '../components/ProbabilityChart.jsx';

export default function Prediction() {
  const { t } = useTranslation();
  const { inputText, prediction, settings, appendToken, history, clearHistory, isUpdating } = useTransformer();
  const [mode, setMode] = useState('final');
  const [chosen, setChosen] = useState(null);
  const [generating, setGenerating] = useState(0);
  const genRef = useRef(null);
  const dist = prediction.distribution;
  const keptByK = dist.filter((d) => d.keptByK).length;
  const keptByP = dist.filter((d) => d.keptByP).length;

  // Clear the highlighted pick when the context or the sampling settings change.
  useEffect(() => setChosen(null), [inputText, settings.temperature, settings.topK, settings.topP]);

  // Autoregressive generation: sample, append, repeat (the context updates between steps).
  useEffect(() => {
    if (generating <= 0 || isUpdating) return undefined;
    genRef.current = setTimeout(() => {
      const pick = sampleToken(dist);
      appendToken(pick.token);
      setGenerating((g) => g - 1);
    }, 650);
    return () => clearTimeout(genRef.current);
  }, [generating, isUpdating, dist, appendToken]);

  const temps = useMemo(
    () => [0.3, 1, 1.8].map((T) => ({ T, top: predictNext(inputText, { temperature: T, topK: 25, topP: 1 }).distribution.slice(0, 5) })),
    [inputText],
  );

  const sourceKey = prediction.source;

  return (
    <div className="space-y-6">
      <ModuleHeader id="prediction" badge={<SimulatedBadge />} />

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Section id="pred-input" title={t('prediction.inputTitle')} description={t('prediction.inputBody')}>
          <SentenceInput />
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => setChosen(sampleToken(dist))} disabled={!dist.length}>
              <Dices size={16} aria-hidden="true" />
              {t('prediction.predict')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setChosen(greedyToken(dist))} disabled={!dist.length}>
              <Target size={16} aria-hidden="true" />
              {t('prediction.greedy')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => chosen && appendToken(chosen.token)} disabled={!chosen}>
              <Plus size={16} aria-hidden="true" />
              {t('prediction.append')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setGenerating(generating ? 0 : 5)}>
              <Wand2 size={16} aria-hidden="true" />
              {generating ? t('prediction.stop') : t('prediction.generate', { n: 5 })}
            </button>
          </div>
          {chosen && (
            <p className="mt-3 rounded-lg bg-pink-500/10 px-3 py-2 text-sm" aria-live="polite">
              {t('prediction.chosen')}: <span className="mono font-bold text-pink-600 dark:text-pink-400">{displayText(chosen.token)}</span> ({(chosen.finalProb * 100).toFixed(1)}%)
            </p>
          )}
          {history.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted">{t('prediction.history')}:</span>
              {history.map((tok, i) => (
                <span key={i} className="chip mono">
                  {displayText(tok)}
                </span>
              ))}
              <button type="button" onClick={clearHistory} className="btn btn-ghost min-h-7 px-2 text-xs" aria-label={t('prediction.clearHistory')}>
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </div>
          )}
        </Section>
        <div className="card card-pad">
          <ModelControls show={['temperature', 'topK', 'topP']} title={t('prediction.samplingTitle')} />
        </div>
      </div>

      <Section
        id="pred-chart"
        title={t('prediction.chartTitle')}
        description={t(`prediction.source.${sourceKey}`)}
        actions={
          <Segmented
            options={[
              { value: 'final', label: t('prediction.afterFiltering') },
              { value: 'raw', label: t('prediction.afterTemperature') },
            ]}
            value={mode}
            onChange={setMode}
            size="sm"
          />
        }
      >
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t('prediction.stats.candidates')} value={dist.length} />
          <Stat label={t('prediction.stats.keptK')} value={keptByK} accent="text-brand-2" />
          <Stat label={t('prediction.stats.keptP')} value={keptByP} accent="text-brand-3" />
          <Stat label={t('prediction.stats.entropy')} value={`${prediction.entropy.toFixed(2)} bits`} accent="text-ink" />
        </div>
        <ProbabilityChart distribution={dist} mode={mode} onPick={(d) => setChosen(d)} chosen={chosen?.token} />
        <p className="mt-2 text-xs text-muted">{t('prediction.chartHint')}</p>
      </Section>

      <Section id="pred-temp" title={t('prediction.tempTitle')} description={t('prediction.tempBody')}>
        <div className="grid gap-4 md:grid-cols-3">
          {temps.map(({ T, top }) => (
            <div key={T} className={`rounded-xl border p-4 ${Math.abs(T - settings.temperature) < 0.26 ? 'border-brand bg-brand/5' : 'border-line'}`}>
              <div className="mb-3 flex items-center justify-between">
                <span className="mono text-sm font-bold">T = {T}</span>
                <span className="text-xs text-muted">{t(`prediction.tempLabels.${T === 0.3 ? 'low' : T === 1 ? 'mid' : 'high'}`)}</span>
              </div>
              <ul className="space-y-1.5">
                {top.map((c) => (
                  <li key={c.token} className="grid grid-cols-[70px_1fr_40px] items-center gap-2 text-xs">
                    <span className="mono truncate">{displayText(c.token)}</span>
                    <span className="h-2.5 rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-gradient-to-r from-brand to-brand-3 transition-all" style={{ width: `${c.prob * 100}%` }} />
                    </span>
                    <span className="mono text-right">{(c.prob * 100).toFixed(0)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="pred-table" title={t('prediction.tableTitle')}>
        <div className="scroll-x max-h-80 overflow-y-auto rounded-xl border border-line">
          <table className="mono w-full min-w-[560px] text-xs">
            <thead className="sticky top-0 bg-surface-2 font-sans">
              <tr className="text-left">
                <th className="p-2">#</th>
                <th className="p-2">{t('prediction.table.token')}</th>
                <th className="p-2">logit</th>
                <th className="p-2">{t('prediction.afterTemperature')}</th>
                <th className="p-2">{t('prediction.afterFiltering')}</th>
                <th className="p-2">{t('prediction.table.status')}</th>
              </tr>
            </thead>
            <tbody>
              {dist.map((d) => (
                <tr key={d.token} className={`border-t border-line ${d.kept ? '' : 'opacity-50'}`}>
                  <td className="p-2">{d.rank + 1}</td>
                  <td className="p-2 font-semibold">{displayText(d.token)}</td>
                  <td className="p-2">{d.logit.toFixed(2)}</td>
                  <td className="p-2">{(d.prob * 100).toFixed(2)}%</td>
                  <td className="p-2 text-brand">{(d.finalProb * 100).toFixed(2)}%</td>
                  <td className="p-2 font-sans">{d.kept ? t('prediction.table.kept') : !d.keptByK ? t('prediction.removedByK') : t('prediction.removedByP')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ConceptCard icon={Sigma} title={t('prediction.concepts.logits.title')}>
          <p>{t('prediction.concepts.logits.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Thermometer} title={t('prediction.concepts.temperature.title')} accent="#f97316">
          <p>{t('prediction.concepts.temperature.body')}</p>
        </ConceptCard>
        <ConceptCard icon={ListOrdered} title={t('prediction.concepts.topk.title')} accent="var(--brand-2)">
          <p>{t('prediction.concepts.topk.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Filter} title={t('prediction.concepts.topp.title')} accent="var(--brand-3)">
          <p>{t('prediction.concepts.topp.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Dices} title={t('prediction.concepts.sampling.title')} accent="#ec4899">
          <p>{t('prediction.concepts.sampling.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Wand2} title={t('prediction.concepts.autoregressive.title')} accent="#10b981">
          <p>{t('prediction.concepts.autoregressive.body')}</p>
        </ConceptCard>
      </div>

      <Takeaways items={[t('prediction.takeaways.0'), t('prediction.takeaways.1'), t('prediction.takeaways.2')]} />
      <ModuleFooterNav id="prediction" />
    </div>
  );
}

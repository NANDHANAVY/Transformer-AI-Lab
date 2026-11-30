import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Zap, Telescope, Rocket, MessageSquare, Languages, ScrollText, CodeXml, Search, Mic, Image, Dna, ScanEye, Layers, Workflow } from 'lucide-react';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, Takeaways } from '../components/ui/Controls.jsx';
import SequenceComparison from '../components/illustrations/SequenceComparison.jsx';

const TIMELINE = ['rules', 'statistical', 'word2vec', 'seq2seq', 'attention', 'transformer', 'pretrained', 'scale', 'chat', 'multimodal'];
const COMPARE_ROWS = ['processing', 'longRange', 'speed', 'memory', 'parallel', 'use'];
const APPS = [
  ['chat', MessageSquare],
  ['translation', Languages],
  ['summarization', ScrollText],
  ['code', CodeXml],
  ['search', Search],
  ['speech', Mic],
  ['vision', Image],
  ['science', Dna],
];

export default function Introduction() {
  const { t } = useTranslation();
  const [era, setEra] = useState('transformer');

  return (
    <div className="space-y-6">
      <ModuleHeader id="introduction" />

      <div className="grid gap-4 md:grid-cols-3">
        <ConceptCard icon={Brain} title={t('intro.what.title')}>
          <p>{t('intro.what.body')}</p>
        </ConceptCard>
        <ConceptCard icon={ScanEye} title={t('intro.keyIdea.title')} accent="var(--brand-2)">
          <p>{t('intro.keyIdea.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Workflow} title={t('intro.pipeline.title')} accent="var(--brand-3)">
          <p>{t('intro.pipeline.body')}</p>
        </ConceptCard>
      </div>

      <Section id="why-title" title={t('intro.why.title')} description={t('intro.why.body')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['parallel', Zap],
            ['longRange', Telescope],
            ['scale', Rocket],
            ['transfer', Layers],
          ].map(([k, Icon]) => (
            <div key={k} className="rounded-xl border border-line bg-surface-2/50 p-4">
              <Icon size={20} className="mb-2 text-brand" aria-hidden="true" />
              <h3 className="mb-1 text-sm font-semibold">{t(`intro.why.${k}.title`)}</h3>
              <p className="text-sm leading-relaxed text-muted">{t(`intro.why.${k}.body`)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="timeline-title" title={t('intro.timeline.title')} description={t('intro.timeline.body')}>
        <div className="scroll-x pb-2">
          <ol className="relative flex min-w-[720px] items-start justify-between gap-1 pt-2" role="tablist" aria-label={t('intro.timeline.title')}>
            <span className="absolute top-[22px] right-4 left-4 h-0.5 bg-gradient-to-r from-brand via-brand-2 to-brand-3" aria-hidden="true" />
            {TIMELINE.map((id) => {
              const active = era === id;
              return (
                <li key={id} className="relative flex flex-1 flex-col items-center">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="timeline-panel"
                    onClick={() => setEra(id)}
                    className="group flex flex-col items-center gap-2 rounded-lg px-1 pb-1"
                  >
                    <span className={`relative z-10 h-5 w-5 rounded-full border-4 transition ${active ? 'scale-125 border-brand bg-surface' : 'border-surface bg-brand-2/60 group-hover:bg-brand'}`} />
                    <span className={`mono text-[11px] ${active ? 'font-bold text-brand' : 'text-muted'}`}>{t(`intro.timeline.items.${id}.year`)}</span>
                    <span className={`max-w-24 text-center text-xs leading-tight ${active ? 'font-semibold text-ink' : 'text-muted'}`}>{t(`intro.timeline.items.${id}.title`)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={era}
            id="timeline-panel"
            role="tabpanel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-4 rounded-xl border border-brand/30 bg-brand/5 p-4"
          >
            <div className="mono text-xs font-semibold text-brand">{t(`intro.timeline.items.${era}.year`)}</div>
            <h3 className="mt-1 text-lg font-semibold">{t(`intro.timeline.items.${era}.title`)}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t(`intro.timeline.items.${era}.body`)}</p>
          </motion.div>
        </AnimatePresence>
      </Section>

      <Section id="compare-title" title={t('intro.compare.title')} description={t('intro.compare.body')}>
        <SequenceComparison />
        <div className="scroll-x mt-6">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
            <caption className="sr-only">{t('intro.table.caption')}</caption>
            <thead>
              <tr>
                <th scope="col" className="border-b border-line p-3 text-left text-muted">
                  {t('intro.table.feature')}
                </th>
                <th scope="col" className="border-b border-line p-3 text-left text-amber-600 dark:text-amber-400">
                  RNN
                </th>
                <th scope="col" className="border-b border-line p-3 text-left text-emerald-600 dark:text-emerald-400">
                  LSTM
                </th>
                <th scope="col" className="border-b border-line p-3 text-left text-brand">
                  Transformer
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row} className="align-top">
                  <th scope="row" className="border-b border-line p-3 text-left font-semibold">
                    {t(`intro.table.rows.${row}.label`)}
                  </th>
                  <td className="border-b border-line p-3 text-muted">{t(`intro.table.rows.${row}.rnn`)}</td>
                  <td className="border-b border-line p-3 text-muted">{t(`intro.table.rows.${row}.lstm`)}</td>
                  <td className="border-b border-line bg-brand/5 p-3 text-ink">{t(`intro.table.rows.${row}.transformer`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="apps-title" title={t('intro.apps.title')} description={t('intro.apps.body')}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {APPS.map(([k, Icon]) => (
            <li key={k} className="flex gap-3 rounded-xl border border-line p-4 transition hover:border-brand/40">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon size={19} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold">{t(`intro.apps.items.${k}.title`)}</h3>
                <p className="text-xs leading-relaxed text-muted">{t(`intro.apps.items.${k}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Takeaways items={[t('intro.takeaways.0'), t('intro.takeaways.1'), t('intro.takeaways.2')]} />
      <ModuleFooterNav id="introduction" />
    </div>
  );
}

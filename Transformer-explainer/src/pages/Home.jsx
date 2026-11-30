import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowRight, Blocks, FlaskConical, GraduationCap, Languages, MousePointerClick, Sparkles } from 'lucide-react';
import { MODULES } from '../config/modules.js';
import { useTransformer } from '../hooks/useTransformer.js';
import { useTokenizer } from '../hooks/useTokenizer.js';
import { predictNext } from '../services/prediction.js';
import { LANGUAGES } from '../i18n.js';
import TokenDisplay from '../components/TokenDisplay.jsx';
import HeroArchitecture from '../components/illustrations/HeroArchitecture.jsx';
import ModuleIllustration from '../components/illustrations/ModuleIllustration.jsx';
import { SimulatedBadge } from '../components/ui/Controls.jsx';

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { inputText, setInput, progress } = useTransformer();
  const [demo, setDemo] = useState(inputText);
  const { tokens, stats, text } = useTokenizer(demo);
  const predictions = useMemo(() => predictNext(text, { temperature: 1, topK: 10, topP: 0.9 }).distribution.slice(0, 3), [text]);

  useEffect(() => {
    document.title = `${t('app.name')} – ${t('home.title')}`;
  }, [t]);

  const openInPlayground = () => {
    setInput(demo);
    navigate('/playground');
  };

  return (
    <div className="space-y-16 pb-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface" aria-labelledby="hero-title">
        <div className="grid-bg absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-brand/20 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-brand-3/20 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.05fr_1fr] lg:p-14">
          <div>
            <motion.span initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="chip mb-5 border-brand/30 text-brand">
              <Sparkles size={13} aria-hidden="true" />
              {t('home.eyebrow')}
            </motion.span>
            <motion.h1 id="hero-title" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="text-4xl leading-[1.1] font-bold sm:text-5xl lg:text-6xl">
              <span className="gradient-text">{t('home.title')}</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
              {t('home.subtitle')}
            </motion.p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/learn/introduction" className="btn btn-primary px-5 py-3 text-base">
                <GraduationCap size={18} aria-hidden="true" />
                {t('home.startLearning')}
              </Link>
              <Link to="/learn/architecture" className="btn btn-secondary px-5 py-3 text-base">
                <Blocks size={18} aria-hidden="true" />
                {t('home.exploreTransformer')}
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-muted">
              <Languages size={14} aria-hidden="true" />
              {LANGUAGES.map((l) => (
                <span key={l.code} lang={l.htmlLang} className="chip">
                  {l.nativeName}
                </span>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="card float-y p-3 sm:p-4">
              <HeroArchitecture tokens={tokens} predictions={predictions} />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive token visualization */}
      <section className="card card-pad" aria-labelledby="try-title">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="try-title" className="flex items-center gap-2 text-2xl font-semibold">
              <MousePointerClick size={22} className="text-brand" aria-hidden="true" />
              {t('home.tryTitle')}
            </h2>
            <p className="mt-1 text-sm text-muted">{t('home.tryBody')}</p>
          </div>
          <SimulatedBadge />
        </div>
        <label htmlFor="home-demo" className="sr-only">
          {t('input.label')}
        </label>
        <input id="home-demo" className="input text-lg" value={demo} onChange={(e) => setDemo(e.target.value.slice(0, 240))} placeholder={t('input.placeholder')} spellCheck={false} />
        <div className="mt-4">
          <TokenDisplay tokens={tokens} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span className="chip">{t('tokenization.stats.tokens')}: {stats.tokens}</span>
          <span className="chip">{t('tokenization.stats.characters')}: {stats.characters}</span>
          {predictions[0] && (
            <span className="chip border-brand/30 text-brand">
              {t('home.nextGuess')}: <span className="mono font-semibold">{predictions[0].token.replace(/ /g, '·')}</span> ({Math.round(predictions[0].finalProb * 100)}%)
            </span>
          )}
          <button type="button" className="btn btn-secondary ml-auto" onClick={openInPlayground}>
            <FlaskConical size={16} aria-hidden="true" />
            {t('home.openPlayground')}
          </button>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-title">
        <h2 id="how-title" className="mb-6 text-center text-3xl font-bold">
          {t('home.howTitle')}
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['tokenize', 'embed', 'attend', 'predict'].map((k, i) => (
            <li key={k} className="card card-pad relative">
              <span className="mono absolute top-4 right-5 text-4xl font-bold text-brand/15">{i + 1}</span>
              <h3 className="mb-2 font-semibold">{t(`home.how.${k}.title`)}</h3>
              <p className="text-sm leading-relaxed text-muted">{t(`home.how.${k}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Modules */}
      <section aria-labelledby="modules-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="modules-title" className="text-3xl font-bold">
              {t('home.modulesTitle')}
            </h2>
            <p className="mt-1 text-muted">{t('home.modulesBody')}</p>
          </div>
          <span className="chip">{t('sidebar.progressLabel', { done: progress.completed.length, total: MODULES.length })}</span>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {MODULES.map((mod, i) => {
            const Icon = mod.icon;
            const done = progress.completed.includes(mod.id);
            return (
              <li key={mod.id}>
                <Link to={mod.path} className="card group flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:border-brand/40">
                  <div className="border-b border-line bg-surface-2/50 p-3">
                    <ModuleIllustration id={mod.id} />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold" style={{ color: mod.accent }}>
                      <Icon size={14} aria-hidden="true" />
                      {t('common.moduleNumber', { number: i + 1 })}
                      {done && <span className="chip ml-auto border-good/40 text-good">{t('common.completed')}</span>}
                    </div>
                    <h3 className="text-lg font-semibold">{t(`modules.${mod.id}.title`)}</h3>
                    <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{t(`modules.${mod.id}.short`)}</p>
                    <span className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand">
                      {t('common.open')}
                      <ArrowRight size={15} className="transition group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

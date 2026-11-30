import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CircleCheck, Circle } from 'lucide-react';
import { MODULES, neighbours } from '../../config/modules.js';
import { useTransformer } from '../../hooks/useTransformer.js';
import ModuleIllustration from '../illustrations/ModuleIllustration.jsx';

/** Page header for a learning module. Also records the visit for progress tracking. */
export function ModuleHeader({ id, children, badge }) {
  const { t } = useTranslation();
  const { visitModule } = useTransformer();
  const mod = MODULES.find((m) => m.id === id);
  const { index } = neighbours(id);
  const Icon = mod?.icon;

  useEffect(() => {
    visitModule(id);
    document.title = `${t(`modules.${id}.title`)} · ${t('app.name')}`;
  }, [id, visitModule, t]);

  return (
    <header className="card relative overflow-hidden">
      <div className="grid-bg absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative grid items-center gap-6 p-5 sm:p-8 md:grid-cols-[1fr_220px]">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="chip" style={{ color: mod?.accent }}>
              {Icon && <Icon size={13} aria-hidden="true" />}
              {t('common.moduleNumber', { number: index + 1 })}
            </span>
            {badge}
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold sm:text-4xl"
          >
            {t(`modules.${id}.title`)}
          </motion.h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">{t(`modules.${id}.intro`)}</p>
          {children}
        </div>
        <div className="hidden md:block">
          <ModuleIllustration id={id} />
        </div>
      </div>
    </header>
  );
}

/** Previous/next navigation and "mark as complete" at the bottom of a module. */
export function ModuleFooterNav({ id }) {
  const { t } = useTranslation();
  const { progress, completeModule } = useTransformer();
  const { prev, next } = neighbours(id);
  const done = progress.completed.includes(id);

  return (
    <nav className="card card-pad flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between" aria-label={t('nav.moduleNav')}>
      {prev ? (
        <Link to={prev.path} className="btn btn-secondary justify-start">
          <ArrowLeft size={16} aria-hidden="true" />
          <span className="truncate">{t(`modules.${prev.id}.title`)}</span>
        </Link>
      ) : (
        <span />
      )}
      <button
        type="button"
        onClick={() => completeModule(id, !done)}
        className={`btn ${done ? 'bg-good/15 text-good' : 'btn-ghost border border-dashed border-line'}`}
        aria-pressed={done}
      >
        {done ? <CircleCheck size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
        {done ? t('common.completed') : t('common.markComplete')}
      </button>
      {next ? (
        <Link to={next.path} onClick={() => completeModule(id, true)} className="btn btn-primary justify-end">
          <span className="truncate">{t(`modules.${next.id}.title`)}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <Link to="/about" onClick={() => completeModule(id, true)} className="btn btn-primary">
          {t('nav.about')}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

export function Section({ title, description, children, actions, id }) {
  return (
    <section className="card card-pad min-w-0" aria-labelledby={id}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 id={id} className="text-xl font-semibold">
                {title}
              </h2>
            )}
            {description && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

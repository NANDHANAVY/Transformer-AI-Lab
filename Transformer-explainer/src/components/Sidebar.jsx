import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CircleCheck, RotateCcw } from 'lucide-react';
import { MODULES } from '../config/modules.js';
import { useTransformer } from '../hooks/useTransformer.js';

/** Module navigation with learning progress. Rendered in the desktop sidebar and the mobile drawer. */
export default function Sidebar({ onNavigate }) {
  const { t } = useTranslation();
  const { progress, resetProgress } = useTransformer();
  const done = progress.completed.length;
  const pct = Math.round((done / MODULES.length) * 100);

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <span className="label">{t('sidebar.progress')}</span>
          <span className="mono text-sm font-semibold text-brand">{pct}%</span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={MODULES.length}
          aria-label={t('sidebar.progressLabel', { done, total: MODULES.length })}
        >
          <div className="h-full rounded-full bg-gradient-to-r from-brand via-brand-2 to-brand-3 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">{t('sidebar.progressLabel', { done, total: MODULES.length })}</p>
      </div>

      <nav aria-label={t('sidebar.modules')}>
        <h2 className="label mb-2 px-2">{t('sidebar.modules')}</h2>
        <ol className="space-y-0.5">
          {MODULES.map((mod, i) => {
            const Icon = mod.icon;
            const completed = progress.completed.includes(mod.id);
            const visited = progress.visited.includes(mod.id);
            return (
              <li key={mod.id}>
                <NavLink
                  to={mod.path}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition ${
                      isActive ? 'bg-brand/10 font-semibold text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line"
                        style={{ color: mod.accent, background: isActive ? `color-mix(in srgb, ${mod.accent} 15%, transparent)` : undefined }}
                      >
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] text-muted">{t('common.moduleNumber', { number: i + 1 })}</span>
                        <span className="block truncate">{t(`modules.${mod.id}.title`)}</span>
                      </span>
                      {completed ? (
                        <CircleCheck size={16} className="text-good" aria-label={t('common.completed')} />
                      ) : visited ? (
                        <span className="h-2 w-2 rounded-full bg-brand-2" aria-label={t('sidebar.visited')} role="img" />
                      ) : null}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ol>
      </nav>

      {(progress.visited.length > 0 || done > 0) && (
        <button type="button" onClick={resetProgress} className="btn btn-ghost mt-auto justify-start text-xs">
          <RotateCcw size={14} aria-hidden="true" />
          {t('sidebar.resetProgress')}
        </button>
      )}
    </div>
  );
}

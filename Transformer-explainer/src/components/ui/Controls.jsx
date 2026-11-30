import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlaskConical, Info } from 'lucide-react';

/** Marks any output that comes from the simulated educational model rather than a trained LLM. */
export function SimulatedBadge({ className = '' }) {
  const { t } = useTranslation();
  return (
    <InfoTip label={t('common.simulatedTooltip')} className={className} align="end">
      <span className="chip border-warn/40 bg-warn/10 text-warn">
        <FlaskConical size={12} aria-hidden="true" />
        {t('common.simulated')}
      </span>
    </InfoTip>
  );
}

/** Accessible tooltip: shown on hover and keyboard focus, described via aria-describedby. */
export function InfoTip({ label, children, className = '', side = 'top', align = 'center' }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children ?? (
        <button type="button" className="rounded-full p-0.5 text-muted hover:text-brand" aria-describedby={id} aria-label={label}>
          <Info size={14} aria-hidden="true" />
        </button>
      )}
      <span
        role="tooltip"
        id={id}
        className={`pointer-events-none absolute z-50 w-max max-w-64 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-normal normal-case tracking-normal text-ink shadow-xl ${
          align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2'
        } ${side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'} ${open ? 'block' : 'hidden'}`}
      >
        {label}
      </span>
    </span>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, format = (v) => v, hint, id: idProp }) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const pct = ((value - min) / (max - min || 1)) * 100;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="flex items-center gap-1 text-sm font-medium text-ink">
          {label}
          {hint && <InfoTip label={hint} />}
        </label>
        <output htmlFor={id} className="mono rounded-md bg-surface-2 px-2 py-0.5 text-sm font-semibold text-brand">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range touch-target"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={String(format(value))}
        style={{ background: `linear-gradient(90deg, var(--brand) ${pct}%, var(--line) ${pct}%)` }}
      />
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="flex items-center gap-1 text-sm font-medium text-ink">
        {label}
        {hint && <InfoTip label={hint} />}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-brand' : 'bg-line'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`}
        />
      </button>
    </div>
  );
}

/** Segmented control (radio group) for a small set of options. */
export function Segmented({ label, options, value, onChange, size = 'md' }) {
  const id = useId();
  return (
    <div className="space-y-2">
      {label && (
        <div id={id} className="text-sm font-medium text-ink">
          {label}
        </div>
      )}
      <div role="radiogroup" aria-labelledby={label ? id : undefined} className="flex flex-wrap gap-1 rounded-xl bg-surface-2 p-1">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.value)}
              className={`flex-1 rounded-lg font-semibold whitespace-nowrap transition ${size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'} ${
                active ? 'bg-surface text-brand shadow-sm' : 'text-muted hover:text-ink'
              }`}
              style={active && opt.color ? { color: opt.color } : undefined}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Simple accessible tabs. */
export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="scroll-x flex gap-1 rounded-xl bg-surface-2 p-1">
      {tabs.map((tab) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              active ? 'bg-surface text-brand shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {Icon && <Icon size={15} aria-hidden="true" />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function Stat({ label, value, accent = 'text-brand' }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2/60 px-3 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div className={`mono text-xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}

/** Card with icon + title + body, used for concept explanations. */
export function ConceptCard({ icon: Icon, title, children, accent = 'var(--brand)' }) {
  return (
    <div className="card card-pad h-full">
      <div className="mb-3 flex items-center gap-3">
        {Icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)`, color: accent }}>
            <Icon size={18} aria-hidden="true" />
          </span>
        )}
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

/** "Key takeaways" list at the end of modules. */
export function Takeaways({ items }) {
  const { t } = useTranslation();
  return (
    <section className="card card-pad border-brand/30 bg-gradient-to-br from-brand/5 to-brand-3/5" aria-labelledby="takeaways-title">
      <h2 id="takeaways-title" className="mb-3 text-lg font-semibold">
        {t('common.takeaways')}
      </h2>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{i + 1}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

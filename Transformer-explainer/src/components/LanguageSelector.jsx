import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages, Check, ChevronDown, Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

/** Accessible language menu (button + listbox) with full keyboard support. */
export default function LanguageSelector() {
  const { t } = useTranslation();
  const { language, current, languages, changeLanguage, loading } = useLanguage();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const rootRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setActive(Math.max(0, languages.findIndex((l) => l.code === language)));
    const onDoc = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    requestAnimationFrame(() => listRef.current?.focus());
    return () => document.removeEventListener('pointerdown', onDoc);
  }, [open, language, languages]);

  const choose = (code) => {
    changeLanguage(code);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % languages.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a - 1 + languages.length) % languages.length);
    } else if (e.key === 'Home') {
      setActive(0);
    } else if (e.key === 'End') {
      setActive(languages.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(languages[active].code);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="btn btn-ghost touch-target min-h-10 gap-1.5 px-2.5"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('language.select')}: ${current.nativeName}`}
        onClick={() => setOpen((o) => !o)}
      >
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Languages size={17} aria-hidden="true" />}
        <span className="hidden sm:inline">{current.nativeName}</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={t('language.label')}
          aria-activedescendant={`${listId}-${languages[active].code}`}
          onKeyDown={onKeyDown}
          className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-2xl focus:outline-none"
        >
          {languages.map((lang, i) => {
            const selected = lang.code === language;
            return (
              <li
                key={lang.code}
                id={`${listId}-${lang.code}`}
                role="option"
                aria-selected={selected}
                lang={lang.htmlLang}
                onClick={() => choose(lang.code)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${
                  i === active ? 'bg-surface-2' : ''
                } ${selected ? 'font-semibold text-brand' : 'text-ink'}`}
              >
                <span>
                  {lang.nativeName}
                  <span className="ml-2 text-xs font-normal text-muted" lang="en">
                    {lang.englishName}
                  </span>
                </span>
                {selected && <Check size={15} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

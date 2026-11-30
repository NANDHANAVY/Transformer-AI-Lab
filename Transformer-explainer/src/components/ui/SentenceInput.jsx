import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, Eraser, Loader2, TriangleAlert } from 'lucide-react';
import { useTransformer } from '../../hooks/useTransformer.js';
import { EXAMPLE_SENTENCES, DEFAULT_TEXT } from '../../context/TransformerContext.jsx';
import { LIMITS } from '../../services/transformer.js';

/**
 * The shared sentence that flows through every module. Editing it here updates tokens, embeddings,
 * attention and predictions everywhere (debounced inside TransformerContext).
 * The text is the learner's own and is never translated when the UI language changes.
 */
export default function SentenceInput({ compact = false, label }) {
  const { t } = useTranslation();
  const id = useId();
  const { inputText, setInput, isUpdating, truncated, totalTokens } = useTransformer();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          {label ?? t('input.label')}
        </label>
        <div className="flex items-center gap-2 text-xs text-muted">
          {isUpdating && (
            <span className="flex items-center gap-1" role="status">
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              {t('common.updating')}
            </span>
          )}
          <span className="mono">
            {inputText.length}/{LIMITS.maxChars}
          </span>
        </div>
      </div>
      <div className="relative">
        <textarea
          id={id}
          value={inputText}
          onChange={(e) => setInput(e.target.value)}
          rows={compact ? 1 : 2}
          maxLength={LIMITS.maxChars}
          spellCheck={false}
          placeholder={t('input.placeholder')}
          className="input resize-none pr-24 text-base leading-relaxed sm:text-lg"
          aria-describedby={`${id}-help`}
        />
        <div className="absolute top-2 right-2 flex gap-1">
          <button type="button" className="btn-ghost btn min-h-8 px-2" onClick={() => setInput('')} aria-label={t('input.clear')} title={t('input.clear')}>
            <Eraser size={16} aria-hidden="true" />
          </button>
          <button type="button" className="btn-ghost btn min-h-8 px-2" onClick={() => setInput(DEFAULT_TEXT)} aria-label={t('input.reset')} title={t('input.reset')}>
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p id={`${id}-help`} className="sr-only">
        {t('input.help')}
      </p>
      {truncated && (
        <p className="flex items-center gap-2 rounded-lg bg-warn/10 px-3 py-2 text-xs text-warn" role="alert">
          <TriangleAlert size={14} aria-hidden="true" />
          {t('errors.tooManyTokens', { max: LIMITS.maxTokens, total: totalTokens })}
        </p>
      )}
      {!inputText.trim() && (
        <p className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted" role="status">
          <TriangleAlert size={14} aria-hidden="true" />
          {t('errors.emptyInput')}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted">{t('input.examples')}:</span>
        {EXAMPLE_SENTENCES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => setInput(ex.text)}
            className={`chip transition hover:border-brand/50 hover:text-ink ${inputText === ex.text ? 'border-brand/60 text-brand' : ''}`}
            title={ex.text}
          >
            {t(`examples.${ex.id}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

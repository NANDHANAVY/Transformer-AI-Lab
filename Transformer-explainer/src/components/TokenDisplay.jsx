import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

/**
 * Coloured token blocks. Each token gets its own hue; leading spaces are shown as "·".
 * When `onSelect` is given, tokens become toggle buttons (keyboard accessible).
 */
export default function TokenDisplay({ tokens, selected = null, onSelect, showIds = true, size = 'md', emptyText, highlight }) {
  const { t } = useTranslation();
  if (!tokens.length) {
    return <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">{emptyText ?? t('errors.emptyInput')}</p>;
  }
  const pad = size === 'sm' ? 'px-1.5 py-0.5 text-xs' : size === 'lg' ? 'px-3 py-2 text-lg' : 'px-2 py-1 text-sm';

  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={t('tokenization.tokenListLabel', { count: tokens.length })}>
      <AnimatePresence initial={false} mode="popLayout">
        {tokens.map((tok) => {
          const isSel = selected === tok.index;
          const dim = highlight && !highlight.includes(tok.index);
          const content = (
            <>
              <span className="mono font-semibold whitespace-pre">{tok.display}</span>
              {showIds && <span className="mono block text-[10px] opacity-70">#{tok.id}</span>}
            </>
          );
          return (
            <motion.li
              key={`${tok.index}-${tok.text}`}
              layout
              initial={{ opacity: 0, scale: 0.8, y: 6 }}
              animate={{ opacity: dim ? 0.35 : 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
            >
              {onSelect ? (
                <button
                  type="button"
                  className={`token-chip touch-target rounded-lg text-center leading-tight transition hover:-translate-y-0.5 ${pad}`}
                  style={{ '--h': tok.hue }}
                  aria-pressed={isSel}
                  aria-label={t('tokenization.tokenAria', { index: tok.index, text: tok.text, id: tok.id })}
                  onClick={() => onSelect(tok.index)}
                >
                  {content}
                </button>
              ) : (
                <span
                  className={`token-chip inline-block rounded-lg text-center leading-tight ${pad}`}
                  style={{ '--h': tok.hue }}
                  aria-label={t('tokenization.tokenAria', { index: tok.index, text: tok.text, id: tok.id })}
                  role="img"
                >
                  {content}
                </span>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Scissors, Hash, BookA, Puzzle } from 'lucide-react';
import { useTransformer } from '../hooks/useTransformer.js';
import { useTokenizer } from '../hooks/useTokenizer.js';
import { characterTokenize, wordTokenize, VOCAB_SIZE } from '../services/tokenizer.js';
import { LIMITS } from '../services/transformer.js';
import { ModuleHeader, ModuleFooterNav, Section } from '../components/ui/ModuleLayout.jsx';
import { ConceptCard, SimulatedBadge, Stat, Takeaways, Toggle } from '../components/ui/Controls.jsx';
import SentenceInput from '../components/ui/SentenceInput.jsx';
import TokenDisplay from '../components/TokenDisplay.jsx';

export default function Tokenization() {
  const { t } = useTranslation();
  const { inputText, setInput, selectedToken, selectToken } = useTransformer();
  const [live, setLive] = useState(true);
  const [draft, setDraft] = useState(inputText);
  const [showIds, setShowIds] = useState(true);
  const { tokens, stats, text } = useTokenizer(inputText, 60);
  const sel = tokens.length ? Math.min(selectedToken, tokens.length - 1) : null;
  const selTok = sel !== null ? tokens[sel] : null;

  const strategies = [
    { key: 'character', count: characterTokenize(text).length },
    { key: 'word', count: wordTokenize(text).length },
    { key: 'subword', count: tokens.length },
  ];
  const maxCount = Math.max(1, ...strategies.map((s) => s.count));

  const reason = (tok) => t(`tokenization.reasons.${tok.reason}`, { text: tok.text.trim() || tok.display });

  return (
    <div className="space-y-6">
      <ModuleHeader id="tokenization" badge={<SimulatedBadge />} />

      <Section
        id="tok-input"
        title={t('tokenization.inputTitle')}
        description={t('tokenization.inputBody')}
        actions={<Toggle label={t('tokenization.liveUpdate')} checked={live} onChange={(v) => { setLive(v); if (!v) setDraft(inputText); }} />}
      >
        {live ? (
          <SentenceInput />
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setInput(draft);
            }}
          >
            <label htmlFor="tok-draft" className="text-sm font-semibold">
              {t('input.label')}
            </label>
            <textarea id="tok-draft" className="input resize-none text-lg" rows={2} value={draft} maxLength={LIMITS.maxChars} onChange={(e) => setDraft(e.target.value)} spellCheck={false} />
            <button type="submit" className="btn btn-primary">
              <Scissors size={16} aria-hidden="true" />
              {t('tokenization.tokenize')}
            </button>
            {draft !== inputText && <span className="ml-3 text-xs text-warn">{t('tokenization.pending')}</span>}
          </form>
        )}
      </Section>

      <Section
        id="tok-output"
        title={t('tokenization.outputTitle')}
        description={t('tokenization.outputBody')}
        actions={<Toggle label={t('tokenization.showIds')} checked={showIds} onChange={setShowIds} />}
      >
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={t('tokenization.stats.tokens')} value={stats.tokens} />
          <Stat label={t('tokenization.stats.characters')} value={stats.characters} accent="text-brand-2" />
          <Stat label={t('tokenization.stats.words')} value={stats.words} accent="text-brand-3" />
          <Stat label={t('tokenization.stats.ratio')} value={stats.charsPerToken.toFixed(2)} accent="text-ink" />
        </div>
        <TokenDisplay tokens={tokens} selected={sel} onSelect={selectToken} showIds={showIds} size="lg" />
        {selTok && (
          <div className="mt-5 grid gap-4 rounded-xl border border-line bg-surface-2/50 p-4 sm:grid-cols-[auto_1fr]" aria-live="polite">
            <span className="token-chip mono self-start rounded-xl px-4 py-3 text-2xl font-bold whitespace-pre" style={{ '--h': selTok.hue }}>
              {selTok.display}
            </span>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              <div>
                <dt className="label">{t('tokenization.detail.position')}</dt>
                <dd className="mono font-semibold">{selTok.index}</dd>
              </div>
              <div>
                <dt className="label">{t('tokenization.detail.id')}</dt>
                <dd className="mono font-semibold">{selTok.id}</dd>
              </div>
              <div>
                <dt className="label">{t('tokenization.detail.type')}</dt>
                <dd className="font-semibold">{t(`tokenization.kinds.${selTok.kind}`)}</dd>
              </div>
              <div>
                <dt className="label">{t('tokenization.detail.chars')}</dt>
                <dd className="mono font-semibold">
                  {selTok.start}–{selTok.end}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-4">
                <dt className="label">{t('tokenization.detail.why')}</dt>
                <dd className="text-muted">{reason(selTok)}</dd>
              </div>
            </dl>
          </div>
        )}
      </Section>

      <Section id="tok-explain" title={t('tokenization.explainTitle')} description={t('tokenization.explainBody')}>
        <div className="scroll-x max-h-96 overflow-y-auto rounded-xl border border-line">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="sticky top-0 bg-surface-2">
              <tr className="text-left">
                <th scope="col" className="p-2.5 font-semibold">#</th>
                <th scope="col" className="p-2.5 font-semibold">{t('tokenization.table.token')}</th>
                <th scope="col" className="p-2.5 font-semibold">{t('tokenization.table.id')}</th>
                <th scope="col" className="p-2.5 font-semibold">{t('tokenization.table.explanation')}</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((tok) => (
                <tr
                  key={tok.index}
                  onClick={() => selectToken(tok.index)}
                  className={`cursor-pointer border-t border-line transition hover:bg-surface-2/60 ${tok.index === sel ? 'bg-brand/5' : ''}`}
                >
                  <td className="mono p-2.5 text-muted">{tok.index}</td>
                  <td className="p-2.5">
                    <span className="token-chip mono rounded-md px-1.5 py-0.5 whitespace-pre" style={{ '--h': tok.hue }}>
                      {tok.display}
                    </span>
                  </td>
                  <td className="mono p-2.5">{tok.id}</td>
                  <td className="p-2.5 text-muted">{reason(tok)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="tok-strategies" title={t('tokenization.strategiesTitle')} description={t('tokenization.strategiesBody')}>
        <div className="space-y-3">
          {strategies.map((s) => (
            <div key={s.key} className="grid items-center gap-2 sm:grid-cols-[160px_1fr_60px]">
              <span className="text-sm font-semibold">{t(`tokenization.strategies.${s.key}.name`)}</span>
              <div className="h-7 overflow-hidden rounded-lg bg-surface-2">
                <div
                  className="flex h-full items-center rounded-lg px-2 text-xs font-semibold text-white transition-all duration-500"
                  style={{ width: `${Math.max(4, (s.count / maxCount) * 100)}%`, background: s.key === 'subword' ? 'linear-gradient(90deg,#7c3aed,#06b6d4)' : s.key === 'word' ? '#3b82f6' : '#94a3b8' }}
                />
              </div>
              <span className="mono text-right text-sm font-bold">{s.count}</span>
              <p className="text-xs text-muted sm:col-span-3">{t(`tokenization.strategies.${s.key}.body`)}</p>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ConceptCard icon={Puzzle} title={t('tokenization.concepts.token.title')}>
          <p>{t('tokenization.concepts.token.body')}</p>
        </ConceptCard>
        <ConceptCard icon={Scissors} title={t('tokenization.concepts.subword.title')} accent="var(--brand-2)">
          <p>{t('tokenization.concepts.subword.body')}</p>
        </ConceptCard>
        <ConceptCard icon={BookA} title={t('tokenization.concepts.vocab.title')} accent="var(--brand-3)">
          <p>{t('tokenization.concepts.vocab.body', { size: VOCAB_SIZE.toLocaleString() })}</p>
        </ConceptCard>
        <ConceptCard icon={Hash} title={t('tokenization.concepts.ids.title')} accent="#ec4899">
          <p>{t('tokenization.concepts.ids.body')}</p>
        </ConceptCard>
      </div>

      <Takeaways items={[t('tokenization.takeaways.0'), t('tokenization.takeaways.1'), t('tokenization.takeaways.2')]} />
      <ModuleFooterNav id="tokenization" />
    </div>
  );
}

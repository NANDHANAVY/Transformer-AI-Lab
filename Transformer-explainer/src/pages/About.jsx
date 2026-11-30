import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, FlaskConical, Languages, Accessibility, ExternalLink, Code2, Heart } from 'lucide-react';
import { LANGUAGES } from '../i18n.js';
import { ConceptCard } from '../components/ui/Controls.jsx';
import Logo from '../components/Logo.jsx';

const REFERENCES = [
  ['Attention Is All You Need (Vaswani et al., 2017)', 'https://arxiv.org/abs/1706.03762'],
  ['Language Models are Unsupervised Multitask Learners – GPT-2 (Radford et al., 2019)', 'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf'],
  ['The Illustrated Transformer (Jay Alammar)', 'https://jalammar.github.io/illustrated-transformer/'],
  ['Transformer Explainer (Polo Club of Data Science, Georgia Tech)', 'https://poloclub.github.io/transformer-explainer/'],
  ['Hugging Face – LLM Course', 'https://huggingface.co/learn/llm-course'],
];

const TECH = ['React 19', 'Vite', 'Tailwind CSS 4', 'D3.js', 'Framer Motion', 'Recharts', 'React Router', 'i18next', 'Lucide'];

export default function About() {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${t('nav.about')} · ${t('app.name')}`;
  }, [t]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="card card-pad flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Logo size={64} />
        <div>
          <h1 className="text-3xl font-bold">{t('about.title')}</h1>
          <p className="mt-2 leading-relaxed text-muted">{t('about.intro')}</p>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <ConceptCard icon={BookOpen} title={t('about.mission.title')}>
          <p>{t('about.mission.body')}</p>
        </ConceptCard>
        <ConceptCard icon={FlaskConical} title={t('about.simulation.title')} accent="var(--warn)">
          <p>{t('about.simulation.body')}</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t('about.simulation.real')}</li>
            <li>{t('about.simulation.simulated')}</li>
          </ul>
        </ConceptCard>
        <ConceptCard icon={Languages} title={t('about.languages.title')} accent="var(--brand-2)">
          <p>{t('about.languages.body')}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {LANGUAGES.map((l) => (
              <span key={l.code} lang={l.htmlLang} className="chip">
                {l.nativeName}
              </span>
            ))}
          </div>
        </ConceptCard>
        <ConceptCard icon={Accessibility} title={t('about.accessibility.title')} accent="var(--brand-3)">
          <p>{t('about.accessibility.body')}</p>
        </ConceptCard>
      </div>

      <section className="card card-pad" aria-labelledby="refs-title">
        <h2 id="refs-title" className="mb-3 text-xl font-semibold">
          {t('about.references')}
        </h2>
        <ul className="space-y-2">
          {REFERENCES.map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 text-sm text-brand hover:underline">
                <ExternalLink size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                {label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">{t('about.inspiration')}</p>
      </section>

      <section className="card card-pad" aria-labelledby="tech-title">
        <h2 id="tech-title" className="mb-3 flex items-center gap-2 text-xl font-semibold">
          <Code2 size={20} className="text-brand" aria-hidden="true" />
          {t('about.tech')}
        </h2>
        <div className="flex flex-wrap gap-2">
          {TECH.map((x) => (
            <span key={x} className="chip text-sm">
              {x}
            </span>
          ))}
        </div>
      </section>

      <p className="flex items-center justify-center gap-1.5 text-sm text-muted">
        <Heart size={14} className="text-pink-500" aria-hidden="true" />
        {t('about.thanks')}
      </p>
    </div>
  );
}

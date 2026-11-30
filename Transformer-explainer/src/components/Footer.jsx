import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Logo from './Logo.jsx';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-line bg-surface/50">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Logo size={22} />
          <span>
            {t('app.name')} · {t('footer.tagline')}
          </span>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link to="/about" className="hover:text-ink">
            {t('nav.about')}
          </Link>
          <a href="https://arxiv.org/abs/1706.03762" target="_blank" rel="noreferrer" className="hover:text-ink">
            {t('footer.paper')}
          </a>
          <span>{t('footer.simulatedNote')}</span>
        </div>
      </div>
    </footer>
  );
}

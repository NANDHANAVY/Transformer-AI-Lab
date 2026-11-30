import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { House, Compass } from 'lucide-react';

export default function NotFound() {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${t('errors.notFoundTitle')} · ${t('app.name')}`;
  }, [t]);
  return (
    <div className="card card-pad mx-auto flex max-w-xl flex-col items-center gap-4 py-16 text-center">
      <Compass size={48} className="text-brand" aria-hidden="true" />
      <h1 className="text-3xl font-bold">{t('errors.notFoundTitle')}</h1>
      <p className="text-muted">{t('errors.notFoundBody')}</p>
      <Link to="/" className="btn btn-primary">
        <House size={16} aria-hidden="true" />
        {t('nav.home')}
      </Link>
    </div>
  );
}

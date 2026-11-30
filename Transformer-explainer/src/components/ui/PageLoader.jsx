import { useTranslation } from 'react-i18next';

export default function PageLoader() {
  const { t } = useTranslation();
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="skeleton h-40 rounded-2xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="skeleton h-48 rounded-2xl" />
        <div className="skeleton h-48 rounded-2xl" />
      </div>
    </div>
  );
}

/** Minimal fallback used before translations have loaded (cannot use t() yet). */
export function BootLoader() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-brand" />
    </div>
  );
}

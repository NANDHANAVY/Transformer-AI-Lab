import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, LANGUAGE_STORAGE_KEY } from '../i18n.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState(i18n.resolvedLanguage || i18n.language || 'en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  useEffect(() => {
    document.documentElement.lang = current.htmlLang;
  }, [current]);

  const changeLanguage = useCallback(
    async (code) => {
      if (!LANGUAGES.some((l) => l.code === code)) return;
      setLoading(true);
      setError(null);
      try {
        // No page reload: i18next swaps the resource bundle and every useTranslation() re-renders.
        await i18n.changeLanguage(code);
        setLanguage(code);
        localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [i18n],
  );

  const value = useMemo(
    () => ({ language, current, languages: LANGUAGES, changeLanguage, loading, error }),
    [language, current, changeLanguage, loading, error],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}

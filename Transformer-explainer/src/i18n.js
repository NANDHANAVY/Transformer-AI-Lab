import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/**
 * Supported interface languages. To add a language: create src/locales/<code>/translation.json with the
 * same keys as `en`, then add an entry here. `htmlLang` is the BCP-47 tag written to <html lang>.
 */
export const LANGUAGES = [
  { code: 'en', nativeName: 'English', englishName: 'English', htmlLang: 'en' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', htmlLang: 'ta' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', htmlLang: 'kn' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', htmlLang: 'hi' },
  { code: 'thanglish', nativeName: 'Thanglish', englishName: 'Tamil (Latin script)', htmlLang: 'ta-Latn' },
  { code: 'kanglish', nativeName: 'Kanglish', englishName: 'Kannada (Latin script)', htmlLang: 'kn-Latn' },
];

export const LANGUAGE_STORAGE_KEY = 'tal-language';
const SUPPORTED = LANGUAGES.map((l) => l.code);

// Each locale becomes its own lazily-loaded chunk; only the active language (plus English fallback) loads.
const loaders = import.meta.glob('./locales/*/translation.json');

const lazyBackend = {
  type: 'backend',
  init() {},
  read(language, _namespace, callback) {
    const load = loaders[`./locales/${language}/translation.json`];
    if (!load) {
      callback(new Error(`Missing locale: ${language}`), null);
      return;
    }
    load()
      .then((mod) => callback(null, mod.default ?? mod))
      .catch((err) => callback(err, null));
  },
};

function initialLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED.includes(saved)) return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2) : 'en';
  return SUPPORTED.includes(nav) ? nav : 'en';
}

i18n
  .use(lazyBackend)
  .use(initReactI18next)
  .init({
    lng: initialLanguage(),
    fallbackLng: 'en',
    supportedLngs: SUPPORTED,
    load: 'currentOnly',
    interpolation: { escapeValue: false },
    react: { useSuspense: true },
    returnObjects: false,
  });

export default i18n;

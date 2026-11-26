import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Arabic (default, right-to-left) and English. Strings live next to the code that uses them as
// { ar, en } pairs: tx({ ar: 'حفظ', en: 'Save' }). Values may be strings or JSX.
// "{name}" placeholders in string pairs are filled from the second argument.
const I18nContext = createContext(null);
const STORAGE_KEY = 'absher:lang';
const LANGS = ['ar', 'en'];

function initialLang() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (LANGS.includes(fromUrl)) return fromUrl;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {
    // storage blocked: fall through
  }
  return 'ar';
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.title = isRtl ? 'أبشر | فاتورة واحدة، فرق كبير' : 'Absher | One bill, a big difference';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang, isRtl]);

  const setLang = useCallback((next) => LANGS.includes(next) && setLangState(next), []);

  const tx = useCallback(
    (pair, vars) => {
      if (pair == null) return '';
      let value = typeof pair === 'object' && !Array.isArray(pair) && ('ar' in pair || 'en' in pair) ? pair[lang] ?? pair.ar : pair;
      if (typeof value === 'string' && vars) {
        for (const [key, replacement] of Object.entries(vars)) value = value.replaceAll(`{${key}}`, String(replacement));
      }
      return value;
    },
    [lang],
  );

  // Errors from the in-browser demo carry both languages; server errors fall back to our own wording.
  const txError = useCallback((error, fallback) => (error?.localized ? tx(error.localized) : tx(fallback)), [tx]);

  const value = useMemo(() => ({ lang, isRtl, dir: isRtl ? 'rtl' : 'ltr', setLang, tx, txError }), [lang, isRtl, setLang, tx, txError]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

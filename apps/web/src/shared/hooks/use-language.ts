import { useSyncExternalStore } from 'react';

import { currentLanguage, directionOf, type Language } from '../i18n';

/** The script in index.html reads the same key, to set the language before the first paint. */
const STORAGE_KEY = 'language';

function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The browser blocks storage. The choice lasts until the page is closed.
  }
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['lang'] });
  return () => {
    observer.disconnect();
  };
}

function setLanguage(language: Language): void {
  document.documentElement.lang = language;
  document.documentElement.dir = directionOf(language);
  saveLanguage(language);
}

interface LanguageState {
  language: Language;
  /** Which way the page runs. Styles don't need it: they use logical properties such as `ms-2` and `text-start`. */
  direction: 'ltr' | 'rtl';
  setLanguage: (language: Language) => void;
}

/** The language of the page. It is that of the browser, if we have it, until the user picks one. */
export function useLanguage(): LanguageState {
  const language = useSyncExternalStore(subscribe, currentLanguage);
  return { language, direction: directionOf(language), setLanguage };
}

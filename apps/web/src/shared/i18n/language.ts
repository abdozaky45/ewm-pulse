export const LANGUAGES = ['en', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Every language calls itself by its own name, whatever the page is in. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: 'English',
  ar: 'العربية',
};

/** For a script, for example to find out whether a text needs help in a page that runs the other way. */
const RIGHT_TO_LEFT = /[\u0600-\u06ff]/;

/** With the calendar and the digits that both languages share, so that numbers can be compared and copied. */
const LOCALES: Readonly<Record<Language, string>> = {
  en: 'en',
  ar: 'ar-u-ca-gregory-nu-latn',
};

/** `lang` on <html> is the only copy of the state: the browser and the styles read it as well. */
export function currentLanguage(): Language {
  return document.documentElement.lang === 'ar' ? 'ar' : 'en';
}

export function directionOf(language: Language): 'ltr' | 'rtl' {
  return language === 'ar' ? 'rtl' : 'ltr';
}

/**
 * Keeps the words of a text in their order where the surroundings run from left to right, like a chart. Without it,
 * the browser would write "16 March" in Arabic as "March 16".
 */
export function isolate(text: string): string {
  return RIGHT_TO_LEFT.test(text) ? `\u2067${text}\u2069` : text;
}

/** Keeps one formatter for each language, because creating it takes longer than using it a hundred times. */
export function perLanguage<Formatter>(create: (locale: string) => Formatter): () => Formatter {
  const formatters = new Map<Language, Formatter>();

  return () => {
    const language = currentLanguage();
    const formatter = formatters.get(language) ?? create(LOCALES[language]);
    formatters.set(language, formatter);
    return formatter;
  };
}

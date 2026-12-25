import { useLanguage } from '@/shared/hooks/use-language';
import { type Language, LANGUAGE_NAMES } from '@/shared/i18n';
import { Button } from '@/shared/ui/button';

/** For a phone, whose header has no room for a whole name. */
const SHORT_NAMES: Readonly<Record<Language, string>> = { en: 'EN', ar: 'ع' };

/** Offers the other language in that language, for somebody who can't read the page. */
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const other = language === 'en' ? 'ar' : 'en';

  return (
    <Button
      variant="ghost"
      size="sm"
      lang={other}
      aria-label={LANGUAGE_NAMES[other]}
      className="px-2"
      onClick={() => {
        setLanguage(other);
      }}
    >
      <span className="sm:hidden">{SHORT_NAMES[other]}</span>
      <span className="hidden sm:inline">{LANGUAGE_NAMES[other]}</span>
    </Button>
  );
}

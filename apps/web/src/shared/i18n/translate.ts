import { currentLanguage, perLanguage } from './language';
import type { GapsOf, Message } from './message';
import { ar } from './messages/ar';
import { en } from './messages/en';

const MESSAGES = { en, ar };

export type MessageKey = keyof typeof en;

type ValueOf<Gap> = Gap extends 'count' ? number : string | number;
type ValuesFor<Key extends MessageKey> = {
  readonly [Gap in GapsOf<(typeof en)[Key]>]: ValueOf<Gap>;
};
/** A text without gaps takes no values. */
type Arguments<Key extends MessageKey> = [GapsOf<(typeof en)[Key]>] extends [never]
  ? []
  : [values: ValuesFor<Key>];

const pluralRules = perLanguage((locale) => new Intl.PluralRules(locale));
const numberFormat = perLanguage(
  (locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
);

/**
 * A text in the language of the page: `t('card.asOf', { time })`. Numbers are written as this language does.
 *
 * Call it while rendering. A constant would keep the language that was there when the file was loaded.
 */
export function t<Key extends MessageKey>(key: Key, ...[values]: Arguments<Key>): string {
  const message: Message = MESSAGES[currentLanguage()][key];
  return fill(message, values ?? {});
}

/** For a key that was put together from data, such as the code of an error. */
export function hasMessage(key: string): boolean {
  return Object.hasOwn(en, key);
}

function fill(message: Message, values: Readonly<Record<string, string | number>>): string {
  const text = typeof message === 'string' ? message : message[formFor(values.count)];
  return (text ?? (message as { other: string }).other).replace(/\{(\w+)\}/g, (_, gap: string) => {
    const value = values[gap] ?? '';
    return typeof value === 'number' ? numberFormat().format(value) : value;
  });
}

function formFor(count: string | number | undefined): Intl.LDMLPluralRule {
  return typeof count === 'number' ? pluralRules().select(count) : 'other';
}

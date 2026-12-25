import { describe, expect, it } from 'vitest';

import { isolate } from './language';
import type { Message } from './message';
import { ar } from './messages/ar';
import { en } from './messages/en';
import { hasMessage, t } from './translate';

const inEnglish = Object.entries<Message>(en);
const inArabic = new Map(Object.entries<Message>(ar));

const formsOf = (message: Message) =>
  typeof message === 'string' ? [message] : Object.values(message);
const gapsOf = (message: Message) =>
  [
    ...new Set(
      formsOf(message).flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name)),
    ),
  ].toSorted();

describe('the messages', () => {
  it('exist in both languages', () => {
    expect([...inArabic.keys()].toSorted()).toEqual(Object.keys(en).toSorted());
  });

  it.each(inEnglish)('of %s have the same gaps', (key, message) => {
    expect(gapsOf(inArabic.get(key) ?? '')).toEqual(gapsOf(message));
  });

  it('are written in the right letters', () => {
    const withoutGaps = (message: Message) =>
      formsOf(message)
        .join(' ')
        .replaceAll(/\{\w+\}/g, '');
    const notArabic = [...inArabic].filter(([, message]) => /[a-z]{2}/.test(withoutGaps(message)));
    const notEnglish = inEnglish.filter(([, message]) =>
      /[\u0600-\u06ff]/.test(withoutGaps(message)),
    );

    expect(notArabic).toEqual([]);
    expect(notEnglish).toEqual([]);
  });

  it('have every form that Arabic needs for the numbers that fill them', () => {
    const { pluralCategories } = new Intl.PluralRules('ar').resolvedOptions();
    const forms = [...inArabic.values()].flatMap((message) =>
      typeof message === 'string' ? [] : Object.keys(message),
    );

    expect(pluralCategories).toEqual(expect.arrayContaining(forms));
  });
});

describe('t', () => {
  it('writes in the language of the page, with values in the gaps', () => {
    expect(t('card.asOf', { time: '11:15 UTC' })).toBe('As of 11:15 UTC');

    document.documentElement.lang = 'ar';

    expect(t('card.asOf', { time: '11:15 UTC' })).toBe('البيانات حتى 11:15 UTC');
  });

  it('writes numbers with the digits that both languages share', () => {
    expect(t('pager.position', { page: 1_200, pages: 3_400 })).toBe('Page 1,200 of 3,400');

    document.documentElement.lang = 'ar';

    expect(t('pager.position', { page: 1_200, pages: 3_400 })).toBe('الصفحة 1,200 من 3,400');
  });

  it('picks the form of a word that the number needs', () => {
    const counts = [1, 2, 5, 11];

    expect(counts.map((count) => t('syncRuns.count', { count }))).toEqual([
      '1 run',
      '2 runs',
      '5 runs',
      '11 runs',
    ]);

    document.documentElement.lang = 'ar';

    expect(counts.map((count) => t('syncRuns.count', { count }))).toEqual([
      'عملية واحدة',
      'عمليتان',
      '5 عمليات',
      '11 عملية',
    ]);
  });
});

it('knows which keys there are', () => {
  expect(hasMessage('error.SAP_TIMEOUT')).toBe(true);
  expect(hasMessage('error.SOMETHING_NEW')).toBe(false);
  expect(hasMessage('toString')).toBe(false);
});

it('keeps the order of Arabic words in a chart', () => {
  expect(isolate('16 مارس')).toBe('\u206716 مارس\u2069');
  expect(isolate('Mar 16')).toBe('Mar 16');
});

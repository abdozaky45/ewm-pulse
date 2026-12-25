/** Like the switch in the header. `test/setup.ts` goes back to English after each test. */
export function switchToArabic(): void {
  document.documentElement.lang = 'ar';
  document.documentElement.dir = 'rtl';
}

/** The name of the app, names of systems and time zones, and the codes and units of SAP. */
const SAME_IN_BOTH = /^(ewm-pulse|SAP|API|UTC|Europe\/Berlin|EN|English|[A-Z]{2,3}|[A-Z]+[\d-]+)$/;
const ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'aria-description'];

/** Words that somebody forgot to translate, in what is shown and in what is only read out. */
export function untranslatedWords(root: Element, allowed: readonly string[] = []): string[] {
  const texts = [root, ...root.querySelectorAll('*')].flatMap((element) => [
    ...ATTRIBUTES.map((name) => element.getAttribute(name) ?? ''),
    ...Array.from(element.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent ?? ''),
  ]);
  const words = texts.flatMap((text) => text.match(/[a-z][\w/:.-]*\w/gi) ?? []);
  return [...new Set(words)].filter((word) => !SAME_IN_BOTH.test(word) && !allowed.includes(word));
}

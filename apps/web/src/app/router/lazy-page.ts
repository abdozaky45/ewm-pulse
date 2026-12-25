import { type ComponentType, lazy, type LazyExoticComponent } from 'react';

/** The code of a page could not be loaded: the network failed, or a new version was deployed. */
export class PageLoadError extends Error {
  constructor(options: ErrorOptions) {
    super('The code of this page could not be loaded.', options);
    this.name = 'PageLoadError';
  }
}

/** Splits a page into its own chunk, which loads when the page is first opened. */
export function lazyPage<Props = object>(
  load: () => Promise<ComponentType<Props>>,
): LazyExoticComponent<ComponentType<Props>> {
  return lazy(async () => {
    try {
      return { default: await load() };
    } catch (cause) {
      throw new PageLoadError({ cause });
    }
  });
}

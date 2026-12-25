import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// How long `findBy…` and `waitFor` wait. One second is too short for a page on a busy computer.
configure({ asyncUtilTimeout: 10_000 });

// jsdom has no matchMedia. In tests the system prefers the light theme and never changes.
vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));

// jsdom has no layout, so nothing can scroll.
vi.stubGlobal('scrollTo', () => undefined);

afterEach(() => {
  cleanup();
  // Whatever a test has chosen in the header.
  localStorage.clear();
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  document.documentElement.classList.remove('dark');
});

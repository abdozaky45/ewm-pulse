import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

/** The script in index.html reads the same key, to set the theme before the first paint. */
const STORAGE_KEY = 'theme';
const SYSTEM_DARK = '(prefers-color-scheme: dark)';

/** The `dark` class on <html> is the only copy of the state: the styles read it as well. */
function readTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

function hasSavedTheme(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false; // The browser blocks storage.
  }
}

function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The browser blocks storage. The choice lasts until the page is closed.
  }
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['class'] });

  const system = window.matchMedia(SYSTEM_DARK);
  const followSystem = () => {
    if (!hasSavedTheme()) {
      applyTheme(system.matches ? 'dark' : 'light');
    }
  };
  system.addEventListener('change', followSystem);

  return () => {
    observer.disconnect();
    system.removeEventListener('change', followSystem);
  };
}

function toggleTheme(): void {
  const next = readTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  saveTheme(next);
}

/** The current theme. It follows the system until the user picks one. */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  return { theme: useSyncExternalStore(subscribe, readTheme), toggleTheme };
}

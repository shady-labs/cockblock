import { useEffect } from 'react';
import { create } from 'zustand';
import { savedTheme } from './theme';

import type { Theme } from './contracts';

function readPreference(key: string) {
  try { return globalThis.localStorage?.getItem(key); }
  catch { return null; }
}

function persist(key: string, value: string) {
  try { localStorage.setItem(key, value); }
  catch { /* Keep the current preference in memory. */ }
}

interface Preferences {
  theme: Theme;
  compact: boolean;
  graphStyle: 'blocks'|'line';
  setGraphStyle(value:'blocks'|'line'): void;
  setTheme(theme: Theme): void;
  toggleCompact(): void;
}

export const usePreferences = create<Preferences>((set, get) => ({
  theme: 'graphite',
  graphStyle: readPreference('downbad.graphStyle') === 'line' ? 'line' : 'blocks',
  setGraphStyle(graphStyle) { persist('downbad.graphStyle', graphStyle); set({graphStyle}); },
  compact: readPreference('overline.compact') === 'true',
  setTheme(theme) {
    persist('overline.theme', theme);
    set({ theme });
  },
  toggleCompact() {
    const compact = !get().compact;
    persist('overline.compact', String(compact));
    set({ compact });
  },
}));

export function useDocumentTheme() {
  const theme = usePreferences(state => state.theme);
  // Hydrate with the server default, then adopt the pre-paint preference.
  useEffect(() => {
    if (savedTheme() === 'light') usePreferences.setState({ theme: 'light' });
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
}

export function ThemeButton() {
  const theme = usePreferences(state => state.theme);
  const setTheme = usePreferences(state => state.setTheme);
  const next = theme === 'light' ? 'graphite' : 'light';
  return <button className="button secondary compact theme-toggle" type="button" aria-label={'Use ' + next + ' theme'} onClick={() => setTheme(next)}>
    {next === 'light' ? 'Light theme' : 'Graphite theme'}
  </button>;
}

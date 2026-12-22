import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'system';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggle: () => void;
}

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
export const isDarkTheme = (t: Theme) => t === 'dark' || (t === 'system' && prefersDark());

export const applyTheme = (t: Theme) => document.documentElement.classList.toggle('dark', isDarkTheme(t));

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, getState) => ({
      theme: 'system',
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      toggle: () => getState().setTheme(isDarkTheme(getState().theme) ? 'light' : 'dark'),
    }),
    { name: 'slotra-theme', partialize: (s) => ({ theme: s.theme }) },
  ),
);

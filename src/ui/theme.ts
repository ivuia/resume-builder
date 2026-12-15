import { useSyncExternalStore } from 'react';

/**
 * Interface theme (light / dark). Only the app chrome changes: the resume is
 * always rendered with its own colors, exactly as it will be exported.
 * The choice is kept in localStorage; the first visit follows the system.
 */
export type UiTheme = 'light' | 'dark';

const KEY = 'rb:ui-theme';
const listeners = new Set<() => void>();

function systemTheme(): UiTheme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getUiTheme(): UiTheme {
  const saved = localStorage.getItem(KEY);
  return saved === 'dark' || saved === 'light' ? saved : systemTheme();
}

export function applyUiTheme(theme: UiTheme = getUiTheme()) {
  document.documentElement.dataset.theme = theme;
  // Beautiful UI / shadcn components follow the `.dark` class.
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1b1b1e' : '#ffffff');
}

export function setUiTheme(theme: UiTheme) {
  localStorage.setItem(KEY, theme);
  // ThemeSwitch already wraps this in its own sweep view transition.
  applyUiTheme(theme);
  listeners.forEach((l) => l());
}

/** Follows the system while the user has not chosen explicitly. */
export function watchSystemTheme() {
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!localStorage.getItem(KEY)) {
      applyUiTheme();
      listeners.forEach((l) => l());
    }
  });
}

export function useUiTheme(): UiTheme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getUiTheme,
  );
}

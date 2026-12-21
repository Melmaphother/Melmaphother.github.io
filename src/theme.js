import { useSyncExternalStore } from 'react';

const preferenceKey = 'site-theme';
const listeners = new Set();

function isDark() {
  return document.documentElement.dataset.theme === 'dark';
}

function applyTheme(theme) {
  if (document.documentElement.dataset.theme === theme) return;
  document.documentElement.dataset.theme = theme;
  listeners.forEach(listener => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

window.addEventListener('storage', (event) => {
  if (event.storageArea !== window.localStorage) return;
  if (event.key === preferenceKey || event.key === null) {
    applyTheme(event.newValue === 'dark' ? 'dark' : 'light');
  }
});

export function useDarkTheme() {
  return useSyncExternalStore(subscribe, isDark);
}

export function toggleTheme() {
  const theme = isDark() ? 'light' : 'dark';
  applyTheme(theme);
  try {
    localStorage.setItem(preferenceKey, theme);
  } catch {
    // The toggle still works for the current page when storage is unavailable.
  }
}

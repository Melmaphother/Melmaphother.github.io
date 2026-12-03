import { useSyncExternalStore } from 'react';

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

let manualDark;

function isDark() {
  return manualDark ?? systemTheme.matches;
}

function refreshTheme() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light';
  listeners.forEach(listener => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

systemTheme.addEventListener('change', refreshTheme);
refreshTheme();

export function useDarkTheme() {
  return useSyncExternalStore(subscribe, isDark);
}

export function toggleTheme() {
  manualDark = !isDark();
  refreshTheme();
}

import { useLayoutEffect, useSyncExternalStore } from 'react';

const storageKey = 'homepage-language';
const languageEvents = ['site-language-change', 'storage', 'pageshow'];
let temporaryLanguage;

export function getSiteLanguage() {
  if (temporaryLanguage) return temporaryLanguage;
  try {
    return localStorage.getItem(storageKey) === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

export function subscribeToSiteLanguage(callback) {
  for (const event of languageEvents) window.addEventListener(event, callback);
  return () => {
    for (const event of languageEvents) window.removeEventListener(event, callback);
  };
}

function setSiteLanguage(lang) {
  try {
    localStorage.setItem(storageKey, lang);
    temporaryLanguage = undefined;
  } catch {
    temporaryLanguage = lang;
  }
  window.dispatchEvent(new Event('site-language-change'));
}

export function useLanguage() {
  const lang = useSyncExternalStore(subscribeToSiteLanguage, getSiteLanguage);
  const t = (en, zh) => lang === 'zh' ? zh : en;
  return { lang, t, setLang: setSiteLanguage };
}

export function useSiteLanguage(title) {
  const language = useLanguage();
  const { lang, t } = language;
  const pageTitle = title && t(...title);

  useLayoutEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.body.classList.toggle('lang-zh', lang === 'zh');
    document.body.classList.toggle('lang-en', lang === 'en');
    if (pageTitle) document.title = pageTitle;
  }, [lang, pageTitle]);

  return language;
}

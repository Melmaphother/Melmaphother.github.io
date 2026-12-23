import { useEffect, useState } from 'react';

export function useSiteLanguage(title) {
  const [lang, setLang] = useState(() => localStorage.getItem('homepage-language') === 'zh' ? 'zh' : 'en');
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const pageTitle = t(...title);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.body.classList.toggle('lang-zh', lang === 'zh');
    document.body.classList.toggle('lang-en', lang === 'en');
    document.title = pageTitle;
    localStorage.setItem('homepage-language', lang);
  }, [lang, pageTitle]);

  return { lang, t, setLang };
}

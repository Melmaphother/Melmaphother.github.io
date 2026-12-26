import React from 'react';
import { Languages } from 'lucide-react';

export function LanguageSwitch({ t, setLang }) {
  const nextLanguage = t('zh', 'en');
  const action = t('Switch to Chinese', '切换至英文');

  return <button type="button" className="icon-button labeled-icon-button" onClick={() => setLang(nextLanguage)} aria-label={action} title={action}>
    <Languages size={18} aria-hidden="true" />
    <span lang={nextLanguage}>{t('中文', 'EN')}</span>
  </button>;
}

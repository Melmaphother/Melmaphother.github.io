import React from 'react';
import { LiquiThemeProvider } from '@liqui-design/glass';
import { getGlassTheme } from '../glass-theme.js';
import { useDarkTheme } from '../theme.js';
import { SiteHeader } from './site-header.jsx';

export function SiteFrame({ t, setLang, activePage, activeSection, onSectionClick, children }) {
  const dark = useDarkTheme();
  const skipHref = activePage === undefined ? '#about' : '#content';

  return <LiquiThemeProvider theme={{ glass: getGlassTheme(dark) }}>
    <a href={skipHref} className="skip-link">{t('Skip to content', '跳至正文')}</a>
    <SiteHeader t={t} setLang={setLang} dark={dark} activePage={activePage} activeSection={activeSection} onSectionClick={onSectionClick} />
    {children}
  </LiquiThemeProvider>;
}

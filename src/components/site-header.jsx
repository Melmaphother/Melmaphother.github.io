import React from 'react';
import { LiquiGlass } from '@liqui-design/glass';
import { BookOpen, BriefcaseBusiness, Compass, Github, Languages, Layers, Moon, Sparkles, Sun } from 'lucide-react';
import { getNavigationGlass } from '../glass-theme.js';
import { toggleTheme } from '../theme.js';

export const sections = [
  ['about', 'Research', '研究', Compass],
  ['publications', 'Publications', '论文', BookOpen],
  ['projects', 'Projects', '项目', Layers],
  ['awards', 'Journey', '经历', BriefcaseBusiness],
];

export function SiteHeader({ t, setLang, dark, activeSection, activePage, onSectionClick }) {
  const onHome = activePage === undefined;
  const nextLanguage = t('zh', 'en');
  const languageAction = t('Switch to Chinese', '切换至英文');
  const themeAction = dark
    ? t('Switch to light theme', '切换浅色主题')
    : t('Switch to dark theme', '切换深色主题');

  return <header className="site-navigation main-navigation">
    <LiquiGlass className="surface topbar navigation-glass" elevated blur={0.35} {...getNavigationGlass(dark)}>
      <a className="navigation-brand wordmark" href={onHome ? '#top' : '/'} aria-label={t('Daoyu Wang, homepage', '王道宇，个人主页')}>
        <img src="/images/favicon/android-chrome-512x512.png" alt="" />
        <span>{t('Daoyu Wang', '王道宇')}</span>
      </a>
      <nav className="site-nav-links" aria-label={t('Main navigation', '主导航')}>
        {sections.map(([id, en, zh, Icon]) => <a key={id} href={`${onHome ? '' : '/'}#${id}`} aria-current={activeSection === id ? 'location' : undefined} onClick={event => onSectionClick?.(event, id)}>
          <Icon size={14} aria-hidden="true" />{t(en, zh)}
        </a>)}
        <a href="/blog/" aria-current={activePage === '/blog/' ? 'page' : undefined}>
          <Sparkles size={14} aria-hidden="true" />{t('Blog', '博客')}
        </a>
      </nav>
      <div className="nav-controls">
        <button type="button" className="icon-button labeled-icon-button" onClick={() => setLang(nextLanguage)} aria-label={languageAction} title={languageAction}>
          <Languages size={18} aria-hidden="true" />
          <span lang={nextLanguage}>{t('中文', 'EN')}</span>
        </button>
        <a className="icon-button source-control" href="https://github.com/Melmaphother/Melmaphother.github.io" target="_blank" rel="noreferrer" aria-label={t('View source on GitHub', '在 GitHub 查看源码')} title={t('View source', '查看源码')}>
          <Github size={18} aria-hidden="true" />
        </a>
        <button type="button" className="icon-button" onClick={toggleTheme} aria-label={themeAction} title={themeAction}>
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
      </div>
    </LiquiGlass>
  </header>;
}

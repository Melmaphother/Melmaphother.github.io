import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LiquiGlass, LiquiThemeProvider } from '@liqui-design/glass';
import { ArrowRight } from 'lucide-react';
import Lenis from 'lenis';
import { ArchiveHeading, ArchivePage, Article, BlogIndex, postTranslation } from './blog.jsx';
import { FloatingMoreWorks } from './components/more-works.jsx';
import { ImagePreview } from './components/image-preview.jsx';
import { ReadingPosition } from './components/reading-position.jsx';
import { SiteHeader } from './components/site-header.jsx';
import { getGlassTheme } from './glass-theme.js';
import { useSiteLanguage } from './language.js';
import { useDarkTheme } from './theme.js';
import { tools, toolUrl } from './tools/catalog.js';
import { useSmoothScroll } from './use-smooth-scroll.js';

const root = document.getElementById('root');
const { posts = [], post } = JSON.parse(document.getElementById('blog-data')?.textContent ?? '{}');
const isWorks = root.dataset.page === 'works';
const title = post
  ? [postTranslation(post, 'en').title + ' · Daoyu Wang', postTranslation(post, 'zh').title + ' · 王道宇']
  : isWorks ? ['More Works · Daoyu Wang', '更多作品 · 王道宇'] : ['Blog · Daoyu Wang', '博客 · 王道宇'];

function ToolGrid({ t }) {
  return <ul className="tool-grid">
    {tools.map(({ slug, name, description, category, Icon }) => <li key={slug}>
      <a className="tool-card" href={toolUrl(slug)} data-tool={slug}>
        <LiquiGlass className="tool-card-glass" contentClassName="tool-card-content" elevated radius={22} bezel={16} refraction={36} blur={1} frost={0.32}>
          <div className="tool-card-top">
            <span className="tool-card-icon"><Icon size={23} aria-hidden="true" /></span>
            <span>{t(...category)}</span>
          </div>
          <h2>{name}</h2>
          <p>{t(...description)}</p>
          <span className="tool-card-open">{t(`Open ${name}`, `打开 ${name}`)}<ArrowRight size={16} aria-hidden="true" /></span>
        </LiquiGlass>
      </a>
    </li>)}
  </ul>;
}

function Archive() {
  const { lang, t, setLang } = useSiteLanguage(title);
  const dark = useDarkTheme();
  const [preview, setPreview] = useState(null);
  useSmoothScroll();

  function openCover(entry) {
    Lenis.get(document.documentElement)?.reset();
    setPreview({ title: entry.title, src: entry.cover });
  }

  return <LiquiThemeProvider theme={{ glass: getGlassTheme(dark) }}>
    <a href="#content" className="skip-link">{t('Skip to content', '跳至正文')}</a>
    <SiteHeader t={t} setLang={setLang} dark={dark} activePage={isWorks ? '/works/' : '/blog/'} />
    <ArchivePage t={t} isArticle={Boolean(post)}>
      {isWorks ? <>
        <ArchiveHeading title={t('More Works', '更多作品')} description={t('A few things I have built.', '我做的一些小工具')} />
        <ToolGrid t={t} />
      </> : post ? <Article post={post} t={t} lang={lang} /> : <BlogIndex posts={posts} t={t} lang={lang} onPreviewCover={openCover} />}
    </ArchivePage>
    {post && <ReadingPosition t={t} />}
    {!isWorks && <FloatingMoreWorks t={t} />}
    {!isWorks && !post && <ImagePreview image={preview} onClose={() => setPreview(null)} t={t} />}
  </LiquiThemeProvider>;
}

createRoot(root).render(<Archive />);

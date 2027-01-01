import React, { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { LiquiGlass } from '@liqui-design/glass';
import { ArrowRight } from 'lucide-react';
import { Article, BlogIndex, articleFragment, postTranslation } from './blog.jsx';
import { ArchiveHeading, ArchivePage } from './components/archive-layout.jsx';
import { FloatingMoreWorks } from './components/more-works.jsx';
import { ImagePreview, useImagePreview } from './components/image-preview.jsx';
import { ReadingPosition } from './components/reading-position.jsx';
import { SiteFrame } from './components/site-frame.jsx';
import { useSiteLanguage } from './language.js';
import { tools, toolUrl } from './tools/catalog.js';
import { useArchiveScroll } from './use-archive-scroll.js';
import { useSmoothScroll } from './use-smooth-scroll.js';

const root = document.getElementById('root');
const { posts = [], post } = JSON.parse(document.getElementById('blog-data')?.textContent ?? '{}');
const isWorks = root.dataset.page === 'works';
const landingScroll = post && articleFragment() && !document.documentElement.hasAttribute('data-blog-landing')
  && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward'
  ? window.scrollY : null;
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
  const { preview, openPreview, closePreview } = useImagePreview();
  const entry = post && postTranslation(post, lang);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (!entry) return;
    if (!mounted.current) {
      mounted.current = true;
      // Keep the position reached in the static article before React replaces it.
      if (landingScroll !== null) window.scrollTo({ top: landingScroll, behavior: 'instant' });
      return;
    }
    const id = articleFragment();
    if (id === 'article-body' || entry.toc.some(section => section.id === id)) {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    }
  }, [entry]);
  useArchiveScroll();
  useSmoothScroll();

  return <SiteFrame t={t} setLang={setLang} activePage={isWorks ? '/works/' : '/blog/'}>
    <ArchivePage t={t} isArticle={Boolean(post)}>
      {isWorks ? <>
        <ArchiveHeading title={t('More Works', '更多作品')} description={t('A few things I have built.', '我做的一些小工具')} />
        <ToolGrid t={t} />
      </> : post ? <Article post={post} t={t} lang={lang} /> : <BlogIndex posts={posts} t={t} lang={lang} onPreview={openPreview} />}
    </ArchivePage>
    <ReadingPosition t={t} />
    {!isWorks && <>
      <FloatingMoreWorks t={t} />
      {!post && <ImagePreview image={preview} onClose={closePreview} t={t} />}
    </>}
  </SiteFrame>;
}

createRoot(root).render(<Archive />);

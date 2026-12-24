import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { SiteColophon } from './site-colophon.jsx';

export function ArchivePage({ t, isArticle = false, backHref = isArticle ? '/blog/' : '/', children }) {
  return <main id="content" tabIndex={-1} className={isArticle ? 'archive-page article-page' : 'archive-page'}>
    <a className="archive-back" href={backHref}>
      <ArrowLeft size={16} aria-hidden="true" />
      {isArticle ? t('All articles', '全部文章') : t('Back to home', '返回主页')}
    </a>
    <div className="archive-content">
      {children}
    </div>
    <footer className="site-footer archive-footer"><SiteColophon t={t} /></footer>
  </main>;
}

export function ArchiveHeading({ title, description }) {
  return <header className="archive-heading">
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </header>;
}

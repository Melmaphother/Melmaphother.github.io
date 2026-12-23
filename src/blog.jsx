import React, { useEffect, useLayoutEffect, useState } from 'react';
import Lenis from 'lenis';
import { ArrowLeft, ImagePlus } from 'lucide-react';
import { SiteColophon } from './components/site-colophon.jsx';

export function postTranslation(post, lang) {
  return post.translations[lang] ?? post.translations.en ?? post.translations.zh;
}

function PostMeta({ post, t }) {
  const formattedDate = new Intl.DateTimeFormat(t('en', 'zh-CN'), { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(post.date));

  return <div className="post-meta">
    <time dateTime={post.date}>{formattedDate}</time>
    {post.sample && <span>{t('Sample article', '示例文章')}</span>}
    {post.draft && <span>{t('Draft', '草稿')}</span>}
  </div>;
}

export function ArchivePage({ t, isArticle = false, children }) {
  return <main id="content" tabIndex={-1} className={isArticle ? 'archive-page article-page' : 'archive-page'}>
    <a className="archive-back" href={isArticle ? '/blog/' : '/'}>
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
    <p>{description}</p>
  </header>;
}

export function BlogIndex({ posts, t, lang, onPreviewCover }) {
  return <>
    <ArchiveHeading title={t('Blog', '博客')} description={t(
      'Reflections and notes on learning, research, and engineering.',
      '关于学习、科研、工程方面的思考和随记。',
    )} />
    <ul className="post-list">
      {posts.map(post => {
        const entry = postTranslation(post, lang);
        return <li key={post.slug}>
          <article className="post-row">
            <div className="work-figure post-figure">
              <PostMeta post={post} t={t} />
              {entry.cover && <button
                type="button"
                className="post-cover"
                style={{ '--cover-zoom': entry.coverZoom }}
                aria-label={t('Enlarge cover: ' + entry.title, '查看封面：' + entry.title)}
                aria-haspopup="dialog"
                onClick={() => onPreviewCover?.(entry)}
              >
                <img src={entry.cover} alt="" loading="lazy" decoding="async" {...entry.coverDimensions} />
                <span className="image-hint"><ImagePlus size={16} aria-hidden="true" /></span>
              </button>}
            </div>
            <div className="post-copy" lang={entry.language}>
              <h2><a className="post-title" href={'/blog/' + post.slug + '/'}>{entry.title}</a></h2>
              <p>{entry.summary}</p>
              {entry.keywords.length > 0 && <ul className="post-keywords" aria-label={t('Keywords', '关键词')}>
                {entry.keywords.map(keyword => <li key={keyword}>{keyword}</li>)}
              </ul>}
            </div>
          </article>
        </li>;
      })}
    </ul>
  </>;
}

function ArticleDetails({ post, entry, t }) {
  const count = new Intl.NumberFormat(t('en', 'zh-CN')).format(entry.wordCount);
  return <aside className="article-details" aria-label={t('Article details', '文章信息')}>
    <dl>
      <div><dt>{t('Published', '发布日期')}</dt><dd><PostMeta post={post} t={t} /></dd></div>
      <div><dt>{t('Word count', '总字数')}</dt><dd>{count}</dd></div>
      <div><dt>{t('Author', '作者')}</dt><dd>{t('Daoyu Wang', '王道宇')}</dd></div>
      {entry.keywords.length > 0 && <div className="article-topics">
        <dt>{t('Topics', '主题')}</dt>
        <dd><ul lang={entry.language}>{entry.keywords.map(keyword => <li key={keyword}>{keyword}</li>)}</ul></dd>
      </div>}
    </dl>
  </aside>;
}

function articleFragment() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
}

function ArticleContents({ entry, t }) {
  const [fragment, setFragment] = useState('');
  useEffect(() => {
    const update = () => setFragment(articleFragment());
    update();
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  if (entry.toc.length < 2) return null;

  // Refresh the scroll limit before Lenis handles the anchor after a layout change.
  return <nav
    className="article-toc"
    aria-label={t('Article sections', '文章章节')}
    onClick={() => Lenis.get(document.documentElement)?.resize()}
  >
    <ul lang={entry.language}>
      {entry.toc.map(({ id, label, level }) => <li key={id} data-level={level}>
        <a href={'#' + encodeURIComponent(id)} aria-current={id === fragment ? 'location' : undefined}>{label}</a>
      </li>)}
    </ul>
  </nav>;
}

export function Article({ post, t, lang }) {
  const entry = postTranslation(post, lang);

  useLayoutEffect(() => {
    const id = articleFragment();
    if (id === 'article-body' || entry.toc.some(section => section.id === id)) {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    }
  }, [entry]);

  return <article className="article">
    <header className="archive-heading article-heading" lang={entry.language}>
      <h1>{entry.title}</h1>
    </header>
    {entry.cover && <div className="article-cover" style={{ '--cover-zoom': entry.coverZoom }}>
      <img src={entry.cover} alt="" {...entry.coverDimensions} />
    </div>}
    <ArticleDetails post={post} entry={entry} t={t} />
    <ArticleContents entry={entry} t={t} />
    <div id="article-body" className="article-body" lang={entry.language} dangerouslySetInnerHTML={{ __html: entry.html }} />
  </article>;
}

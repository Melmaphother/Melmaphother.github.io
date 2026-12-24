import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import GithubSlugger from 'github-slugger';
import matter from 'gray-matter';
import { imageSize } from 'image-size';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import { SKIP, visit } from 'unist-util-visit';
import { Article, BlogIndex, postTranslation } from './src/blog.jsx';
import { ArchivePage } from './src/components/archive-layout.jsx';

const contentDir = resolve('blog');
const blogEntry = 'blog/index.html';
const blogOrigin = 'https://melmaphother.com';
const slugPattern = '[a-z0-9]+(?:-[a-z0-9]+)*';
const articleRoute = new RegExp('^/blog/(' + slugPattern + ')(?:/|/index\\.html)?$');
const imageExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);
const wordSegmenter = new Intl.Segmenter('en', { granularity: 'word' });

const markdownSchema = {
  ...defaultSchema,
  // Markdown handlers generate already-prefixed footnote IDs and matching links.
  // Raw HTML from Markdown does not enter the output tree.
  clobberPrefix: '',
  attributes: {
    ...defaultSchema.attributes,
    code: [['className', /^language-./, 'math-inline', 'math-display']],
  },
};

function readTranslation(directory, lang) {
  const filename = resolve(directory, lang + '.md');
  if (!existsSync(filename)) return null;

  const text = readFileSync(filename, 'utf8').replace(/^\uFEFF/, '');
  if (!/^---\r?\n/.test(text)) throw new Error(filename + ' needs YAML front matter.');
  const { data, content } = matter(text);
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : data.date;
  const parsed = new Date(date);
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
      || Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(filename + ' needs a date in YYYY-MM-DD format.');
  }
  for (const field of ['title', 'summary']) {
    if (typeof data[field] !== 'string' || !data[field].trim()) {
      throw new Error(filename + ' needs a ' + field + ' in its front matter.');
    }
  }
  const keywords = data.keywords ?? [];
  if (!Array.isArray(keywords) || keywords.some(keyword => typeof keyword !== 'string' || !keyword.trim())) {
    throw new Error(filename + ' needs a list of non-empty strings for keywords.');
  }
  const coverZoom = data.coverZoom;
  if (coverZoom !== undefined && (!Number.isFinite(coverZoom) || coverZoom < 1)) {
    throw new Error(filename + ' needs a coverZoom number of at least 1.');
  }
  return {
    filename,
    article: {
      title: data.title,
      summary: data.summary,
      language: lang === 'zh' ? 'zh-CN' : 'en',
      keywords: [...new Set(keywords.map(keyword => keyword.trim()))],
      coverZoom,
    },
    metadata: { date, sample: data.sample === true, draft: data.draft === true },
    cover: data.cover,
    content,
  };
}

function registerImage({ directory, slug, assets }, src) {
  const filename = typeof src === 'string' && resolve(directory, decodeURIComponent(src));
  const assetPath = filename && relative(directory, filename);
  if (!assetPath || isAbsolute(assetPath) || assetPath.split(sep)[0] !== 'images'
      || !imageExtensions.has(extname(filename).toLowerCase())
      || !existsSync(filename) || !statSync(filename).isFile()) {
    throw new Error('Missing or invalid image in ' + slug + ': ' + src);
  }
  const url = '/blog/' + slug + '/' + assetPath.split(sep).map(encodeURIComponent).join('/');
  assets.set(url, filename);
  return url;
}

function imageDimensions(filename) {
  try {
    const { width, height, orientation } = imageSize(readFileSync(filename));
    if (width && height) {
      return orientation >= 5 && orientation <= 8 ? { width: height, height: width } : { width, height };
    }
  } catch {
    // Images without intrinsic dimensions can still be rendered.
  }
  return {};
}

function countWords(stats) {
  return tree => {
    const parts = [];
    visit(tree, 'text', node => { parts.push(node.value); });
    const prose = parts.join(' ');
    const han = prose.match(/\p{Script=Han}/gu)?.length ?? 0;
    const otherWords = [...wordSegmenter.segment(prose.replace(/\p{Script=Han}/gu, ' '))]
      .filter(segment => segment.isWordLike).length;
    stats.wordCount = han + otherWords;
  };
}

function prepareMarkdown(article, toc) {
  const slugger = new GithubSlugger();
  return tree => {
    visit(tree, 'element', node => {
      if (node.tagName === 'h2' || node.tagName === 'h3') {
        const parts = [];
        visit(node, 'text', text => { parts.push(text.value); });
        const label = parts.join('').trim();
        if (label) {
          const id = 'section-' + slugger.slug(label);
          node.properties.id = id;
          toc.push({ id, label, level: Number(node.tagName[1]) });
        }
      }
      if (node.tagName !== 'img') return;
      const src = node.properties.src;
      if (!src || /^(?:\/|[a-z][a-z\d+.-]*:)/i.test(src)) return;

      const url = registerImage(article, src);
      node.properties.src = url;
      node.properties.loading = 'lazy';
      node.properties.decoding = 'async';
      Object.assign(node.properties, imageDimensions(article.assets.get(url)));
    });
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'table' || index === undefined || !parent) return;
      parent.children[index] = {
        type: 'element', tagName: 'div', properties: { className: ['article-table'] }, children: [node],
      };
      return SKIP;
    });
  };
}

async function readBlog(includeDrafts) {
  const posts = [];
  const assets = new Map();

  for (const item of readdirSync(contentDir, { withFileTypes: true })) {
    if (!item.isDirectory() || item.name.startsWith('.')) continue;
    const slug = item.name;
    const directory = resolve(contentDir, slug);
    const article = { directory, slug, assets };
    const entries = ['en', 'zh'].map(lang => [lang, readTranslation(directory, lang)]).filter(([, entry]) => entry);
    if (!entries.length) continue;
    if (!new RegExp('^' + slugPattern + '$').test(slug)) throw new Error('Invalid blog directory name: ' + slug);

    const metadata = entries[0][1].metadata;
    if (entries.some(([, entry]) => Object.keys(metadata).some(key => metadata[key] !== entry.metadata[key]))) {
      throw new Error('Article languages must share date, sample, and draft fields: ' + slug);
    }
    if (metadata.draft && !includeDrafts) continue;

    const translations = {};
    for (const [lang, entry] of entries) {
      try {
        const stats = { toc: [] };
        const html = await unified()
          .use(remarkParse).use(remarkGfm).use(remarkMath)
          .use(countWords, stats)
          .use(remarkRehype)
          .use(rehypeSanitize, markdownSchema)
          .use(prepareMarkdown, article, stats.toc)
          .use(rehypeKatex)
          .use(rehypeStringify)
          .process(entry.content);
        const mathError = html.messages.find(message => message.source === 'rehype-katex');
        if (mathError) throw mathError;
        const cover = entry.cover == null ? undefined : registerImage(article, entry.cover);
        const coverDimensions = cover ? imageDimensions(assets.get(cover)) : undefined;
        translations[lang] = { ...entry.article, ...stats, cover, coverDimensions, html: String(html) };
      } catch (error) {
        throw new Error('Could not render ' + entry.filename + ': ' + error.message, { cause: error });
      }
    }
    posts.push({ slug, ...metadata, translations });
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return {
    posts,
    assets,
    index: posts.map(({ translations, ...meta }) => ({
      ...meta,
      translations: Object.fromEntries(Object.entries(translations).map(
        ([lang, { html, toc, wordCount, ...entry }]) => [lang, entry],
      )),
    })),
  };
}

function pageHtml(template, posts, post) {
  const translation = post && postTranslation(post, 'en');
  const lang = translation?.language === 'zh-CN' ? 'zh' : 'en';
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const body = post ? React.createElement(Article, { post, lang, t }) : React.createElement(BlogIndex, { posts, lang, t });
  const content = renderToStaticMarkup(React.createElement(ArchivePage, { t, isArticle: Boolean(post) }, body));
  const data = JSON.stringify(post ? { post } : { posts }).replaceAll('<', '\\u003c');
  let html = template.replace('<!-- blog-content -->', () => `<div data-blog-fallback="${lang}">${content}</div>`)
    .replace('<!-- blog-data -->', () => '<script id="blog-data" type="application/json">' + data + '</script>');

  if (post) {
    const title = renderToStaticMarkup(React.createElement('title', null, translation.title + ' · ' + t('Daoyu Wang', '王道宇')));
    const description = renderToStaticMarkup(React.createElement('meta', { name: 'description', content: translation.summary }));
    const canonical = blogOrigin + '/blog/' + post.slug + '/';
    html = html.replace('<html lang="en"', '<html lang="' + translation.language + '"')
      .replace(/<title>[^<]+<\/title>/, () => title)
      .replace(/<meta name="description"[^>]*>/, () => description)
      .replace(blogOrigin + '/blog/"', canonical + '"');
    if (post.sample || post.draft) html = html.replace('</head>', '<meta name="robots" content="noindex">\n</head>');
    if (translation.cover) {
      const coverMeta = renderToStaticMarkup(React.createElement('meta', { property: 'og:image', content: blogOrigin + translation.cover }));
      html = html.replace('</head>', () => coverMeta + '\n</head>');
    }
  }
  return html;
}

export function blogContent() {
  let pending;
  return {
    name: 'blog-content',
    configureServer(server) {
      server.watcher.on('all', (_event, file) => {
        if (!file.startsWith(contentDir + sep)) return;
        pending = undefined;
        server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const match = articleRoute.exec(url.pathname);
        const isList = url.pathname === '/blog/' || url.pathname === '/' + blogEntry;
        if (!match && !isList) return next();
        try {
          const { posts, index } = await (pending ??= readBlog(true));
          const post = match && posts.find(entry => entry.slug === match[1]);
          if (!post && !isList) return next();
          if (post && url.pathname === '/blog/' + post.slug) {
            res.writeHead(302, { Location: url.pathname + '/' + url.search });
            res.end();
            return;
          }
          const template = await server.transformIndexHtml('/' + blogEntry, readFileSync(blogEntry, 'utf8'), req.url);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(pageHtml(template, index, post));
        } catch (error) {
          next(error);
        }
      });
    },
    writeBundle: {
      order: 'post',
      async handler(options) {
        const { posts, assets, index } = await readBlog(false);
        const entry = resolve(options.dir, blogEntry);
        const template = readFileSync(entry, 'utf8');
        writeFileSync(entry, pageHtml(template, index));
        for (const post of posts) {
          const destination = resolve(options.dir, 'blog', post.slug);
          mkdirSync(destination, { recursive: true });
          writeFileSync(resolve(destination, 'index.html'), pageHtml(template, index, post));
        }
        for (const [url, source] of assets) {
          cpSync(source, resolve(options.dir, '.' + decodeURIComponent(url)));
        }
      },
    },
  };
}

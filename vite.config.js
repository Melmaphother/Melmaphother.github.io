import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cpSync, existsSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { blogContent } from './blog-content.js';

const legacyToolPaths = new Set(['/nanobanana-peel', '/texpurify', '/qrstamp']);
const publicDataFiles = new Set(['publications.json', 'projects.json']);

function sectionEntries(directory) {
  const children = readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => resolve(directory, entry.name, 'index.html'))
    .filter(entry => existsSync(entry));

  return [resolve(directory, 'index.html'), ...children];
}

const sectionPages = [
  ...['blog', 'news', 'publications', 'projects'].map(section => resolve(section, 'index.html')),
  ...sectionEntries('works'),
];
const sectionPaths = new Set(sectionPages.map(entry => `/${relative(process.cwd(), dirname(entry)).split(sep).join('/')}`));

export default defineConfig({
  build: {
    rollupOptions: {
      input: [resolve('index.html'), ...sectionPages],
    },
  },
  plugins: [react(), tailwindcss(), blogContent(), {
    name: 'existing-static-sites',
    configureServer(server) {
      // Vite serves public files by their full path, while Pages serves directory indexes.
      server.middlewares.use((request, response, next) => {
        const url = new URL(request.url, 'http://localhost');
        if (sectionPaths.has(url.pathname)) {
          response.writeHead(302, { Location: `${url.pathname}/${url.search}` });
          response.end();
          return;
        }

        const directory = url.pathname.replace(/\/$/, '');
        if (legacyToolPaths.has(directory)) request.url = `${directory}/index.html${url.search}`;
        if (publicDataFiles.has(url.pathname.slice(1))) request.url = `/src${url.pathname}${url.search}`;
        next();
      });
    },
    closeBundle() {
      for (const entry of ['images', 'works/qrstamp/assets', 'works/qrstamp/vendor']) {
        cpSync(resolve(entry), resolve('dist', entry), { recursive: true });
      }
      for (const file of publicDataFiles) {
        cpSync(resolve('src', file), resolve('dist', file));
      }
    },
  }],
  base: '/',
  appType: 'mpa',
});

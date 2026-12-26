import { getGlassTheme, getNavigationGlass } from '../glass-theme.js';
import { toggleTheme, useDarkTheme } from '../theme.js';
import { useSmoothScroll } from '../use-smooth-scroll.js';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LiquiGlass, LiquiThemeProvider } from '@liqui-design/glass';
import { Sun, Moon, House, Github, ChevronDown, ImageMinus, FileText, QrCode, Ban, Upload, SlidersHorizontal, RotateCcw, Copy, Link, Download, WandSparkles, Check, TriangleAlert, X, ShieldCheck } from 'lucide-react';
import { FloatingMoreWorks } from '../components/more-works.jsx';
import { LanguageSwitch } from '../components/language-switch.jsx';
import { SiteColophon } from '../components/site-colophon.jsx';
import { useLanguage, useSiteLanguage } from '../language.js';
import { tools, toolUrl } from './catalog.js';
import { localizeTool } from './language.js';

const current = tools.find(({ slug }) => slug === document.body.dataset.tool);
const iconMap = { Ban, QrCode, Upload, SlidersHorizontal, RotateCcw, Copy, Link, Download, WandSparkles, Check, TriangleAlert, X, ShieldCheck, Github, ChevronDown, FileText, ImageMinus };
const toastIcons = { '✅': Check, '⚠️': TriangleAlert, '❌': X, '⬇️': Download };
const roots = [];

function Theme({ children }) {
  const dark = useDarkTheme();
  return <LiquiThemeProvider theme={{ glass: getGlassTheme(dark) }}>{children}</LiquiThemeProvider>;
}
function Glass({ className = '', children, radius = 100, ...props }) {
  return <LiquiGlass elevated radius={radius} bezel={12} refraction={48} blur={0.35} className={`tool-glass ${className}`} {...props}>{children}</LiquiGlass>;
}
function Header() {
  const dark = useDarkTheme();
  const { t, setLang } = useSiteLanguage();
  useSmoothScroll({ allowNestedScroll: true });
  const { slug, name, Icon } = current;
  return <Theme><Glass className="tool-nav navigation-glass" {...getNavigationGlass(dark)}>
    <a className="navigation-brand" href={toolUrl(slug)}><Icon aria-hidden="true" /><span>{name}</span></a>
    <div className="nav-controls">
      <a className="icon-button" href="/" aria-label={t('Back to homepage', '返回主页')} title={t('Back to homepage', '返回主页')}><House size={18} aria-hidden="true" /></a>
      <LanguageSwitch t={t} setLang={setLang} />
      <a className="icon-button source-control" href="https://github.com/Melmaphother/Melmaphother.github.io" target="_blank" rel="noreferrer" aria-label={t('View source on GitHub', '在 GitHub 查看源码')} title={t('View source', '查看源码')}><Github size={18} aria-hidden="true" /></a>
      <button className="icon-button" type="button" onClick={toggleTheme} aria-label={dark ? t('Switch to light theme', '切换浅色主题') : t('Switch to dark theme', '切换深色主题')} title={dark ? t('Light theme', '浅色主题') : t('Dark theme', '深色主题')}>{dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>
    </div>
  </Glass></Theme>;
}

function ToolActions() {
  const { t } = useLanguage();
  const [toast, setToast] = useState(null);
  const [toastHeight, setToastHeight] = useState(0);
  const toastRef = useRef(null);

  useEffect(() => {
    let timer;
    function showToast({ detail }) {
      clearTimeout(timer);
      setToast(detail.message ? detail : null);
      if (detail.message) timer = setTimeout(() => setToast(null), 3000);
    }
    document.addEventListener('tool-toast', showToast);
    return () => {
      document.removeEventListener('tool-toast', showToast);
      clearTimeout(timer);
    };
  }, []);

  useLayoutEffect(() => {
    if (!toast) return;
    const element = toastRef.current;
    const measure = () => setToastHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [toast]);

  const Icon = toastIcons[toast?.icon] ?? Check;
  return <Theme>
    <FloatingMoreWorks t={t} currentTool={current.slug} additionalOffset={toast ? toastHeight + 12 : 0} />
    <div ref={toastRef} className={toast ? 'toast visible' : 'toast'} role="status">
      <Glass className="toast-glass" radius={18}>
        <Icon className="toast-icon" size={18} aria-hidden="true" />
        <span className="toast-message">{toast && t(...toast.message)}</span>
      </Glass>
    </div>
  </Theme>;
}

function ToolColophon() {
  const { t } = useLanguage();
  return <SiteColophon t={t} />;
}

function mount(node, element) {
  const root = createRoot(node);
  roots.push(root);
  root.render(element);
  return root;
}
localizeTool();
mount(document.getElementById('tool-chrome'), <Header />);
mount(document.getElementById('tool-colophon'), <ToolColophon />);
mount(document.getElementById('tool-actions'), <ToolActions />);
for (const node of document.querySelectorAll('[data-icon]')) {
  const Icon = iconMap[node.dataset.icon];
  if (!Icon) continue;

  const defaultIcon = <Icon size={18} aria-hidden="true" />;
  const root = mount(node, defaultIcon);
  if (node.hasAttribute('data-copy-feedback')) {
    let resetTimer;
    node.closest('button').addEventListener('tool-copy-success', () => {
      clearTimeout(resetTimer);
      root.render(<Check size={18} aria-hidden="true" />);
      resetTimer = setTimeout(() => root.render(defaultIcon), 1500);
    });
  }
}
// Add an independent glass backing without replacing native controls or their
// event listeners. Processing, clipboard, export and selected-state logic stay
// owned by each tool. Only chrome and material surfaces are shared.
const surfaceSelectors = '.action-btn, .settings-toggle, .segmented, .edge-tabs, .logo-color-mode, .format-switch, .background-switch, .size-switch, .download-button, .reset-button, .secondary-actions button, .corner-menu';
for (const host of document.querySelectorAll(surfaceSelectors)) {
  host.classList.add('tool-glass-host');
  const backing = document.createElement('span');
  backing.className = 'tool-material';
  backing.setAttribute('aria-hidden', 'true');
  host.appendChild(backing);
  const popup = host.matches('.corner-menu');
  mount(backing, <Theme><Glass className="tool-material-glass" radius={popup ? 18 : 100} /></Theme>);
}

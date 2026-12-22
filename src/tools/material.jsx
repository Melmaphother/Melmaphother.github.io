import { getGlassTheme, getNavigationGlass } from '../glass-theme.js';
import { toggleTheme, useDarkTheme } from '../theme.js';
import { useSmoothScroll } from '../use-smooth-scroll.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { LiquiGlass, LiquiThemeProvider } from '@liqui-design/glass';
import { Popover } from '@base-ui/react/popover';
import { Sun, Moon, House, Github, ChevronDown, FlaskConical, ImageMinus, FileText, QrCode, Ban, Upload, SlidersHorizontal, RotateCw, Copy, Download, WandSparkles, Check, TriangleAlert, X, Clipboard, ShieldCheck } from 'lucide-react';
import { MoreWorksPanel, tools } from '../components/more-works.jsx';
import './tools.css';

const current = tools.find(([slug]) => slug === document.body.dataset.tool);
const iconMap = { Ban, QrCode, Upload, SlidersHorizontal, RotateCw, Copy, Download, WandSparkles, Check, TriangleAlert, X, Clipboard, ShieldCheck, Github, ChevronDown, FileText, ImageMinus };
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
  useSmoothScroll({ allowNestedScroll: true });
  const [slug, name, , , Icon] = current;
  return <Theme><Glass className="tool-nav navigation-glass" {...getNavigationGlass(dark)}>
    <a className="navigation-brand" href={`/${slug}/`}><Icon aria-hidden="true" /><span>{name}</span></a>
    <div className="nav-controls">
      <Popover.Root>
        <Popover.Trigger className="icon-button labeled-icon-button tool-switcher" aria-label="More works">
          <FlaskConical size={18} aria-hidden="true" /><span>More works</span><ChevronDown size={14} aria-hidden="true" />
        </Popover.Trigger>
        <MoreWorksPanel currentTool={slug} />
      </Popover.Root>
      <a className="icon-button" href="/" aria-label="Back to homepage" title="Back to homepage"><House size={18} /></a>
      <a className="icon-button" href="https://github.com/Melmaphother/Melmaphother.github.io" target="_blank" rel="noreferrer" aria-label="View source on GitHub" title="View source"><Github size={18} /></a>
      <button className="icon-button" type="button" onClick={toggleTheme} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
    </div>
  </Glass></Theme>;
}

function mount(node, element) {
  const root = createRoot(node);
  roots.push(root);
  root.render(element);
  return root;
}
mount(document.getElementById('tool-chrome'), <Header />);
for (const node of document.querySelectorAll('[data-icon]')) {
  const Icon = iconMap[node.dataset.icon];
  if (Icon) mount(node, <Icon size={18} aria-hidden="true" />);
}
// Add an independent glass backing without replacing native controls or their
// event listeners. Processing, clipboard, export and selected-state logic stay
// owned by each tool. Only chrome and material surfaces are shared.
const surfaceSelectors = '.action-btn, .settings-toggle, .toast, .segmented, .edge-tabs, .logo-color-mode, .format-switch, .background-switch, .size-switch, .download-button, .reset-button, .secondary-actions button, .corner-menu';
for (const host of document.querySelectorAll(surfaceSelectors)) {
  host.classList.add('tool-glass-host');
  const backing = document.createElement('span');
  backing.className = 'tool-material';
  backing.setAttribute('aria-hidden', 'true');
  host.appendChild(backing);
  const popup = host.matches('.toast, .corner-menu');
  mount(backing, <Theme><Glass className="tool-material-glass" radius={popup ? 18 : 100} /></Theme>);
}
const toastIcon = document.querySelector('.toast-icon');
if (toastIcon) {
  const root = mount(toastIcon, <Check size={18} aria-hidden="true" />);
  document.addEventListener('tool-toast', (event) => {
    const Icon = { '✅': Check, '⚠️': TriangleAlert, '❌': X, '📋': Clipboard, '⬇️': Download }[event.detail] || Check;
    root.render(<Icon size={18} aria-hidden="true" />);
  });
}
const upload = document.querySelector('body[data-tool="nanobanana-peel"] #upload-zone');
if (upload) {
  upload.setAttribute('tabindex', '0');
  upload.setAttribute('role', 'button');
  upload.setAttribute('aria-label', 'Upload an image');
  upload.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); document.getElementById('file-input').click(); }
  });
}
const settingsToggle = document.getElementById('settings-toggle');
if (settingsToggle) {
  const panel = document.getElementById('settings-panel');
  const update = () => settingsToggle.setAttribute('aria-expanded', !panel.classList.contains('collapsed'));
  settingsToggle.setAttribute('aria-controls', 'settings-grid');
  update();
  settingsToggle.addEventListener('click', update);
}

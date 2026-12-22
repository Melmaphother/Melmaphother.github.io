import { getGlassTheme, getNavigationGlass } from './glass-theme.js';
import { toggleTheme, useDarkTheme } from './theme.js';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LiquiGlass, LiquiThemeProvider } from '@liqui-design/glass';
import { Dialog } from '@base-ui/react/dialog';
import { Popover } from '@base-ui/react/popover';
import Lenis from 'lenis';
import { ArrowUpRight, Sun, Moon, Github, Mail, GraduationCap, University, BookOpen, Layers, Compass, BriefcaseBusiness, FlaskConical, X, ImagePlus, MessageCircleQuestion, BookHeart, FileText, Code2, Database, Globe, Trophy, Presentation, Languages, ListFilter, ChevronsDown, ChevronsUp } from 'lucide-react';
import { MoreWorksPanel } from './components/more-works.jsx';
import { Button } from './components/button';
import content from './content.json';
import newsData from './news.json';
import publicationsData from '../publications.json';
import projectsData from '../projects.json';
import './site.css';

const socialLinks = [
  ['Google Scholar', '谷歌学术', 'https://scholar.google.com/citations?user=uM4iaOUAAAAJ&hl=zh-CN', GraduationCap],
  ['GitHub', 'GitHub', 'https://github.com/melmaphother', Github],
  ['Zhihu', '知乎', 'https://www.zhihu.com/people/melmaphother/posts', MessageCircleQuestion],
  ['Xiaohongshu', '小红书', 'https://www.xiaohongshu.com/user/profile/6126f8a100000000010058b0?m_source=pwa', BookHeart],
];
const chineseAuthorNames = {
  "Daoyu Wang": "王道宇",
  "Shuo Yu": "于硕",
  "Mingyue Cheng": "程明月",
  "Qi Liu": "刘淇",
  "Xiaoyu Tao": "陶小玉",
  "Qingchuan Li": "李晴川",
  "Tian Gao": "高天",
  "Zhiding Liu": "刘芷町",
  "Chengzhong Chu": "储诚中",
  "Yu Duan": "段誉",
  "Mingkang Long": "龙明康",
  "Enhong Chen": "陈恩红",
  "Chunli Liu": "刘春丽",
  "Shijin Wang": "王士进",
  "Jie Ouyang": "欧阳杰",
  "Yucong Luo": "罗彧淙",
  "Yiju Zhang": "张义举",
  "Yitong Zhou": "周奕同",
  "Yuqian Wang": "王雨乾",
  "Zirui Liu": "刘子瑞",
  "Qingyang Mao": "毛清扬",
  "Mingfan Pan": "潘明凡",
  "Tingyue Pan": "潘廷岳",
  "Shilong Zhang": "张世龙",
  "Bokai Pan": "潘铂凯",
  "Changqing Zhang": "张长清",
  "Yaguo Liu": "刘亚国",
  "Jiahao Wang": "王嘉豪",
  "Yuting Zeng": "曾玉婷",
  "Tongxuan Liu": "刘童璇",
  "Chenyi Lei": "雷陈奕",
  "Ze Guo": "郭泽",
  "Xin Li": "李鑫",
  "Jiqian Yang": "杨纪千"
};
const sections = [
  ['about', 'Research', '研究', Compass],
  ['publications', 'Publications', '论文', BookOpen],
  ['projects', 'Projects', '项目', Layers],
  ['awards', 'Journey', '经历', BriefcaseBusiness],
];
const linkLabels = {
  pdf: ['Paper', '论文'], code: ['Code', '代码'], data: ['Data', '数据'],
  benchmark: ['Benchmark', '评测基准'],
  project: ['Website', '项目主页'], website: ['Website', '项目主页'], leaderboard: ['Leaderboard', '排行榜'],
  poster: ['Poster', '海报'], slides: ['Slides', '幻灯片'],
};
const linkIcons = {
  pdf: FileText, code: Code2, data: Database, benchmark: Database,
  project: Globe, website: Globe, leaderboard: Trophy, poster: Presentation, slides: Presentation,
};
const allPublications = [...publicationsData.publications]
  .sort((a, b) => (b.sortDate ?? '').localeCompare(a.sortDate ?? ''));
const selectedPublications = allPublications.filter(paper => paper.selected === 1)
  .sort((a, b) => (a.selectedOrder ?? Infinity) - (b.selectedOrder ?? Infinity));
const news = [...newsData].sort((a, b) => b.month.localeCompare(a.month));
const recentNewsCount = 6;
const shortMonths = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];
function formatMonth(date, t) {
  const [year, monthCode] = date.split('-');
  const month = Number(monthCode);
  return t(`${shortMonths[month - 1]} ${year}`, `${year} 年 ${month} 月`);
}
function Panel({ className = '', children }) { return <div className={`academic-panel ${className}`}>{children}</div>; }
function Surface({ className = '', children, ...props }) {
  return <LiquiGlass elevated radius={28} bezel={20} refraction={48} blur={0.35} className={`surface ${className}`} {...props}>{children}</LiquiGlass>;
}
function WorkFilter({ t, value, onChange }) {
  const isSelected = value === 'selected';
  const label = isSelected ? t('Selected', '精选') : t('All', '全部');
  const action = isSelected ? t('Show all items', '显示全部') : t('Show selected items', '显示精选');
  return <button
    type="button"
    className="icon-button labeled-icon-button work-filter"
    aria-label={`${label} · ${action}`}
    data-active={isSelected}
    title={action}
    onClick={() => onChange(isSelected ? 'all' : 'selected')}
  >
    <ListFilter size={18} aria-hidden="true" />
    <span>{label}</span>
  </button>;
}
function Legacy({ name }) {
  return <div className="legacy-content" dangerouslySetInnerHTML={{ __html: content[name] }} />;
}
function News({ t }) {
  const [expanded, setExpanded] = useState(false);
  const visibleNews = expanded ? news : news.slice(0, recentNewsCount);
  const ToggleIcon = expanded ? ChevronsUp : ChevronsDown;

  return <section className="news-section" aria-labelledby="news-heading">
    <div className="section-heading">
      <h2 id="news-heading">{t('News', '动态')}</h2>
      {news.length > recentNewsCount && <button
        type="button"
        className="icon-button labeled-icon-button news-toggle"
        aria-expanded={expanded}
        aria-controls="news-list"
        onClick={() => setExpanded(!expanded)}
      >
        <ToggleIcon size={18} aria-hidden="true" />
        <span>{expanded ? t('Show less', '收起') : t('Show all', '展开全部')}</span>
      </button>}
    </div>
    <ul id="news-list" className="news-list">
      {visibleNews.map(({ month, en, zh, highlight, highlightZh, url, highlights }) => {
        const date = formatMonth(month, t);
        let remaining = t(en, zh);
        const emphasized = (highlights ?? [{ highlight, highlightZh, url }]).map(({ highlight, highlightZh, url }) => {
          const keyword = t(highlight, highlightZh ?? highlight);
          const start = remaining.indexOf(keyword);
          if (start === -1) return null;
          const before = remaining.slice(0, start);
          remaining = remaining.slice(start + keyword.length);
          return <React.Fragment key={keyword}>
            {before}
            <strong>{url ? (
              <a href={url} target="_blank" rel="noreferrer">
                {keyword}<ArrowUpRight size={12} aria-hidden="true" />
              </a>
            ) : keyword}</strong>
          </React.Fragment>;
        });
        return <li key={en} className="news-item">
          <time dateTime={month}>[{date}]</time>{' '}
          {emphasized}{remaining}
        </li>;
      })}
    </ul>
  </section>;
}
function SectionHeading({ t, number, title, zh, subtitle, subtitleZh, filter, onFilter }) {
  return <div className="section-heading">
    <div><div className="eyebrow"><span>{number}</span>{t(subtitle, subtitleZh)}</div><h2>{t(title, zh)}</h2></div>
    {filter && <WorkFilter t={t} value={filter} onChange={onFilter} />}
  </div>;
}
function WorkCard({ item, type, index, t, onPreview }) {
  const correspondingAuthorLabel = t('Corresponding Author', '通讯作者');
  const month = item.sortDate?.slice(0, 7);
  return <article className={`work-card ${type}`}>
    <div className="work-figure">
      {month && <time className="work-date" dateTime={month}>{formatMonth(month, t)}</time>}
      <button className="work-image" onClick={() => onPreview(item)} aria-label={t(`Enlarge figure: ${item.title}`, `查看大图：${item.title}`)}>
        <img src={item.thumbnail} alt={item.title} loading="lazy" />
        <span className="image-hint"><ImagePlus size={16} /></span>
      </button>
    </div>
    <div className="work-content">
      <div className="work-meta"><span className="work-index">{String(index + 1).padStart(2, '0')}</span><span className="venue-badge">{(item.award && t(item.award, item.awardZh || item.award)) || (type === 'publication' ? t('Preprint', '预印本') : t('Open source', '开源项目'))}</span></div>
      <h3>{item.title}</h3>
      <p className="authors">
        {item.authors.map((englishName, i) => {
          const author = t(englishName, chineseAuthorNames[englishName] || englishName);
          const isStudentFirstAuthor = type === 'publication' && i === 1
            && item.authors[0] === 'Mingyue Cheng' && englishName === 'Daoyu Wang';
          return <React.Fragment key={`${englishName}-${i}`}>
            {i > 0 && t(', ', '、')}
            {englishName.includes('Daoyu Wang') ? <strong>{author}</strong> : author}
            {isStudentFirstAuthor && t(' (First Student Author)', '（学生一作）')}
            {englishName === item.correspondingAuthor && (
              <sup title={correspondingAuthorLabel} aria-label={correspondingAuthorLabel}>*</sup>
            )}
          </React.Fragment>;
        })}
      </p>
      <p className="venue">{t(item.venue, item.venueZh || item.venue)}</p>
      <div className="work-links">{Object.entries(item.links || {}).map(([key, href]) => { const Icon = linkIcons[key] || Globe; return <a key={key} href={href} target="_blank" rel="noreferrer"><Icon size={14} aria-hidden="true" />{t(...(linkLabels[key] || [key, key]))}</a>; })}</div>
    </div>
  </article>;
}
function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('homepage-language') || 'en');
  const dark = useDarkTheme();
  const toolsGlass = dark ? { material: 'frost', saturation: 0 } : {};
  const [pubFilter, setPubFilter] = useState('selected');
  const visiblePublications = pubFilter === 'all' ? allPublications : selectedPublications;
  const [projectFilter, setProjectFilter] = useState('selected');
  const [active, setActive] = useState('about');
  const [compactTools, setCompactTools] = useState(false);
  const [preview, setPreview] = useState(null);
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const nextLanguage = t('zh', 'en');
  const languageAction = t('Switch to Chinese', '切换至英文');
  function openPreview(item) {
    Lenis.get(document.documentElement)?.reset();
    setPreview(item);
  }
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.body.className = `lang-${lang}`;
    document.title = lang === 'zh' ? '王道宇 - 个人主页' : 'Daoyu Wang - Homepage';
    localStorage.setItem('homepage-language', lang);
  }, [lang]);
  useEffect(() => {
    const desktopScroll = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let lenis;
    function syncScroll() {
      lenis?.destroy();
      lenis = undefined;
      if (!desktopScroll.matches) return;
      lenis = new Lenis({
        lerp: 0.11,
        wheelMultiplier: 0.95,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        anchors: true,
      });
    }
    syncScroll();
    desktopScroll.addEventListener('change', syncScroll);
    return () => {
      desktopScroll.removeEventListener('change', syncScroll);
      lenis?.destroy();
    };
  }, []);
  useEffect(() => {
    let frame = 0;
    const updateActive = () => {
      frame = 0;
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      setCompactTools(scrollTop > 80);
      if (scrollTop > 0 && scrollHeight - clientHeight - scrollTop <= 2) {
        setActive(sections.at(-1)[0]);
        return;
      }

      const boundary = Math.max(110, window.innerHeight * 0.18);
      let current = 'about';
      if (scrollTop > 0) {
        sections.forEach(([id]) => {
          const node = document.getElementById(id);
          if (node && node.getBoundingClientRect().top <= boundary) current = id;
        });
      }
      setActive(current);
    };
    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(updateActive);
    };
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.querySelector('.details-column'));
    updateActive();
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return <LiquiThemeProvider theme={{ glass: getGlassTheme(dark) }}>
    <a href="#about" className="skip-link">{t('Skip to content', '跳至正文')}</a>
    <header className="site-navigation">
      <Surface className="topbar navigation-glass" {...getNavigationGlass(dark)}>
        <a className="navigation-brand wordmark" href="#top" aria-label={t('Daoyu Wang, back to top', '王道宇，回到顶部')}><img src="images/favicon/android-chrome-512x512.png" alt="" /><span>{t('Daoyu Wang', '王道宇')}</span></a>
        <nav className="desktop-nav" aria-label={t('Main navigation', '主导航')}>{sections.map(([id, en, zh, Icon]) => <a key={id} href={`#${id}`} className={active === id ? 'active' : ''} aria-current={active === id ? 'location' : undefined}><Icon size={14} aria-hidden="true" />{t(en, zh)}</a>)}</nav>
        <div className="nav-controls">
          <button type="button" className="icon-button labeled-icon-button" onClick={() => setLang(nextLanguage)} aria-label={languageAction} title={languageAction}>
            <Languages size={18} aria-hidden="true" />
            <span lang={nextLanguage}>{t('中文', 'EN')}</span>
          </button>
          <a className="icon-button" href="https://github.com/Melmaphother/Melmaphother.github.io" target="_blank" rel="noreferrer" aria-label={t('View source on GitHub', '在 GitHub 查看源码')} title={t('View source', '查看源码')}><Github size={18} aria-hidden="true" /></a>
          <button className="icon-button" onClick={toggleTheme} aria-label={t(dark ? 'Switch to light theme' : 'Switch to dark theme', dark ? '切换浅色主题' : '切换深色主题')}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        </div>
      </Surface>
    </header>
    <main id="top" className="page">
      <aside className="profile-sidebar">
      <header className="hero">
        <div className="hero-copy">
          <h1>
            <span className={`name-primary ${lang === 'zh' ? 'chinese-name' : ''}`}>{t('Daoyu Wang', '王道宇')}</span>
            <span className={`name-secondary ${lang === 'en' ? 'chinese-name' : ''}`}>{t('王道宇', 'Daoyu Wang')}</span>
          </h1>
          <p className="academic-role"><University size={15} aria-hidden="true" /><span>{t('CS Master Student · University of Science and Technology of China', '计算机科学与技术硕士在读 · 中国科学技术大学')}</span></p>
          <a className="email-link" href="mailto:daoyu.wang@mail.ustc.edu.cn"><Mail size={15} aria-hidden="true" /><span>daoyu.wang@mail.ustc.edu.cn</span></a>
          <div className="social-links">{socialLinks.map(([en, zh, href, Icon]) => <a href={href} key={en} target="_blank" rel="noreferrer"><Icon size={15} aria-hidden="true" />{t(en, zh)}</a>)}</div>
        </div>
        <img className="academic-portrait" src="images/profile.png" alt={t('Portrait of Daoyu Wang', '王道宇的照片')} fetchPriority="high" />
      </header>
      </aside>
      <div className="details-column">
      <div className="intro-grid">
        <Panel className="section-surface intro-section"><div id="about" className="section-anchor" /><SectionHeading t={t} number="01" title="About Me" zh="关于我" subtitle="THE PERSON" subtitleZh="研究者" /><Legacy name="about" /></Panel>
        <Panel className="section-surface interest-section"><div id="research-interest" className="section-anchor" /><SectionHeading t={t} number="02" title="Research Interests" zh="研究方向" subtitle="THE QUESTIONS" subtitleZh="探索方向" /><Legacy name="research-interest" /></Panel>
        <News t={t} />
      </div>
      <section id="publications" className="work-section">
        <SectionHeading t={t} number="03" title="Publications" zh="论文与研究" subtitle="PUBLICATIONS" subtitleZh="学术论文" filter={pubFilter} onFilter={setPubFilter} />
        <Panel className="work-surface"><div className="work-list">{visiblePublications.map((p, i) => <WorkCard t={t} onPreview={openPreview} key={p.title} item={p} type="publication" index={i} />)}</div></Panel>

      </section>
      <section id="projects" className="work-section">
        <SectionHeading t={t} number="04" title="Projects and Competitions" zh="项目与竞赛" subtitle="PROJECTS AND COMPETITIONS" subtitleZh="开源与实践" filter={projectFilter} onFilter={setProjectFilter} />
        <div className="project-grid">{projectsData.projects.filter(p => projectFilter === 'all' || p.selected === 1).map((p, i) => <Panel key={p.title} className="project-surface"><WorkCard t={t} onPreview={openPreview} item={p} type="project" index={i} /></Panel>)}</div>
      </section>
      <div className="journey-grid">
        <Panel className="section-surface awards-surface"><div id="awards" className="section-anchor" /><SectionHeading t={t} number="05" title="Awards" zh="荣誉奖项" subtitle="RECOGNITION" subtitleZh="成长印记" /><Legacy name="awards" /></Panel>
        <Panel className="section-surface experiences-surface"><div id="experiences" className="section-anchor" /><SectionHeading t={t} number="06" title="Education" zh="教育经历" subtitle="EDUCATION" subtitleZh="我的旅程" /><Legacy name="experiences" /></Panel>
        <Panel className="section-surface internships-surface"><div id="internships" className="section-anchor" /><SectionHeading t={t} number="07" title="Internships" zh="实习经历" subtitle="INTERNSHIPS" subtitleZh="实践经历" /><Legacy name="internships" /></Panel>
      </div>
      <div className="footer-content"><Legacy name="footer" /><div className="footer-colophon"><span>© {new Date().getFullYear()} {t('Daoyu Wang', '王道宇')}</span><span><a href="https://github.com/Melmaphother/Melmaphother.github.io" target="_blank" rel="noreferrer">{t('View source', '查看源码')}<Github size={13} aria-hidden="true" /></a></span></div></div>
      </div>
    </main>
    <Popover.Root>
      <Surface className="tools-trigger-surface" radius={100} bezel={12} refraction={48} {...toolsGlass}>
        <Popover.Trigger className="tools-trigger" data-compact={compactTools} aria-label={t('More works', '更多工具')}><FlaskConical size={20} aria-hidden="true" /><span>{t('More works', '更多工具')}</span></Popover.Trigger>
      </Surface>
      <MoreWorksPanel t={t} />
    </Popover.Root>
    <Dialog.Root open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}>
      <Dialog.Portal><Dialog.Backdrop className="dialog-backdrop" data-lenis-prevent="" /><Dialog.Popup aria-describedby={undefined} data-lenis-prevent="" render={<Surface className="image-dialog" radius={18} bezel={12} refraction={45} frost={0.16} />}><div className="dialog-header"><Dialog.Title className="preview-title">{preview?.title}</Dialog.Title><Dialog.Close nativeButton={false} render={<Button size="sm" glass={{ radius: 100, bezel: 8 }} className="dialog-close-button" />} aria-label={t('Close image', '关闭图片')}><X size={21} /></Dialog.Close></div>{preview && <img className="preview-image" src={preview.thumbnail} alt={preview.title} />}</Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
  </LiquiThemeProvider>;
}
createRoot(document.getElementById('root')).render(<App />);

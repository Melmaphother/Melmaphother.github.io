import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { FlaskConical, Github, Mail, GraduationCap, University, Sparkles } from 'lucide-react';
import { ImagePreview, useImagePreview } from './components/image-preview.jsx';
import { FloatingMoreWorks } from './components/more-works.jsx';
import { ReadingPosition } from './components/reading-position.jsx';
import { SiteColophon } from './components/site-colophon.jsx';
import { SiteFrame } from './components/site-frame.jsx';
import { HomeSection, NewsSection, WorkSection } from './home/academic-sections.jsx';
import { AboutContent, ResearchContent, AwardsContent, EducationContent, InternshipsContent, HomeFooterContent } from './home/home-content.jsx';
import { useSectionNavigation } from './home/section-navigation.js';
import { useSiteLanguage } from './language.js';
import { useSmoothScroll } from './use-smooth-scroll.js';

const socialLinks = [
  ['Google Scholar', '谷歌学术', 'https://scholar.google.com/citations?user=uM4iaOUAAAAJ&hl=zh-CN', GraduationCap],
  ['GitHub', 'GitHub', 'https://github.com/melmaphother', Github],
];

function ProfileSidebar({ lang, t }) {
  return <aside className="profile-sidebar">
    <header className="hero">
      <div className="hero-copy">
        <h1>
          <span className={`name-primary ${lang === 'zh' ? 'chinese-name' : ''}`}>{t('Daoyu Wang', '王道宇')}</span>
          <span className={`name-secondary ${lang === 'en' ? 'chinese-name' : ''}`}>{t('王道宇', 'Daoyu Wang')}</span>
        </h1>
        <p className="academic-role"><University size={15} aria-hidden="true" /><span>{t('CS Master Student · University of Science and Technology of China', '计算机科学与技术硕士在读 · 中国科学技术大学')}</span></p>
        <a className="email-link" href="mailto:daoyu.wang@mail.ustc.edu.cn"><Mail size={15} aria-hidden="true" /><span>daoyu.wang@mail.ustc.edu.cn</span></a>
        <div className="social-links">
          {socialLinks.map(([en, zh, href, Icon]) => <a href={href} key={en} target="_blank" rel="noreferrer"><Icon size={15} aria-hidden="true" />{t(en, zh)}</a>)}
          <a href="/blog/"><Sparkles size={15} aria-hidden="true" />{t('Blog', '博客')}</a>
          <a href="/works/"><FlaskConical size={15} aria-hidden="true" />{t('More Works', '更多作品')}</a>
        </div>
      </div>
      <img className="academic-portrait" src="images/profile.png" alt={t('Portrait of Daoyu Wang', '王道宇的照片')} fetchPriority="high" />
    </header>
  </aside>;
}

function HomePage() {
  const { lang, t, setLang } = useSiteLanguage(['Daoyu Wang - Homepage', '王道宇 - 个人主页']);
  const { preview, openPreview, closePreview } = useImagePreview();

  useEffect(() => {
    // The language preference controls section heights before we align the fragment.
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ behavior: 'instant' });
  }, []);

  useSmoothScroll();
  const { activeSection, selectSection, detailsRef } = useSectionNavigation();

  return <SiteFrame t={t} setLang={setLang} activeSection={activeSection} onSectionClick={selectSection}>
    <main id="top" className="page">
      <ProfileSidebar lang={lang} t={t} />
      <div className="details-column" ref={detailsRef}>
        <div className="intro-grid">
          <HomeSection id="about" className="intro-section" title={t('About Me', '关于我')}>
            <AboutContent />
          </HomeSection>
          <HomeSection id="research-interest" className="interest-section" title={t('Research Interests', '研究方向')}>
            <ResearchContent />
          </HomeSection>
          <NewsSection t={t} />
        </div>
        <WorkSection id="publications" t={t} onPreview={openPreview} />
        <WorkSection id="projects" t={t} onPreview={openPreview} />
        <div className="journey-grid">
          <HomeSection id="awards" className="awards-surface" title={t('Awards', '荣誉奖项')}>
            <AwardsContent />
          </HomeSection>
          <HomeSection id="experiences" className="experiences-surface" title={t('Education', '教育经历')}>
            <EducationContent />
          </HomeSection>
          <HomeSection id="internships" className="internships-surface" title={t('Internships', '实习经历')}>
            <InternshipsContent />
          </HomeSection>
        </div>
      </div>
      <div className="footer-content">
        <div className="footer-inner">
          <HomeFooterContent />
          <SiteColophon t={t} />
        </div>
      </div>
    </main>
    <ReadingPosition t={t} />
    <FloatingMoreWorks t={t} />
    <ImagePreview image={preview} onClose={closePreview} t={t} />
  </SiteFrame>;
}

createRoot(document.getElementById('root')).render(<HomePage />);

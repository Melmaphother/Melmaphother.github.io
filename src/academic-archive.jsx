import React from 'react';
import { createRoot } from 'react-dom/client';
import { academicSections } from './academic-data.js';
import { NewsList, WorkList } from './components/academic-content.jsx';
import { ArchiveHeading, ArchivePage } from './components/archive-layout.jsx';
import { ImagePreview, useImagePreview } from './components/image-preview.jsx';
import { FloatingMoreWorks } from './components/more-works.jsx';
import { ReadingPosition } from './components/reading-position.jsx';
import { SiteFrame } from './components/site-frame.jsx';
import { useSiteLanguage } from './language.js';
import { useArchiveScroll } from './use-archive-scroll.js';
import { useSmoothScroll } from './use-smooth-scroll.js';

const root = document.getElementById('root');
const section = root.dataset.page;
const { title, zh, href, items, type } = academicSections[section];
const isNews = section === 'news';

function AcademicArchive() {
  const { t, setLang } = useSiteLanguage([`${title} · Daoyu Wang`, `${zh} · 王道宇`]);
  const { preview, openPreview, closePreview } = useImagePreview();
  useArchiveScroll();
  useSmoothScroll();

  return <SiteFrame t={t} setLang={setLang} activePage={href} activeSection={isNews ? 'about' : section}>
    <ArchivePage t={t} backHref={`/#${section}`}>
      <ArchiveHeading title={t(title, zh)} />
      {isNews ? <NewsList items={items} t={t} /> : <WorkList className="archive-work-list" items={items} type={type} t={t} onPreview={openPreview} titleTag="h2" />}
    </ArchivePage>
    <ReadingPosition t={t} />
    <FloatingMoreWorks t={t} />
    {!isNews && <ImagePreview image={preview} onClose={closePreview} t={t} />}
  </SiteFrame>;
}

createRoot(root).render(<AcademicArchive />);

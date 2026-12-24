import React, { useState } from 'react';
import { ArrowUpRight, ChevronsDown, ChevronsUp } from 'lucide-react';
import { academicSections } from '../academic-data.js';
import { NewsList, WorkList } from '../components/academic-content.jsx';

const recentNewsCount = 6;

function ListToggle({ expanded, controls, onToggle, children }) {
  const Icon = expanded ? ChevronsUp : ChevronsDown;
  return <button type="button" className="icon-button labeled-icon-button section-toggle"
    aria-expanded={expanded} aria-controls={controls} onClick={onToggle}>
    <Icon size={18} aria-hidden="true" />
    <span>{children}</span>
  </button>;
}

function SectionHeading({ title, href, id, children }) {
  return <div className="section-heading">
    <h2 id={id}>
      {href ? <a className="section-title-link" href={href}>
        <span>{title}</span><ArrowUpRight size={17} aria-hidden="true" />
      </a> : title}
    </h2>
    {children}
  </div>;
}

export function HomeSection({ id, title, className, children }) {
  return <div className={`section-surface ${className}`}>
    <div id={id} className="section-anchor" />
    <SectionHeading title={title} />
    <div className="home-content"><section>{children}</section></div>
  </div>;
}

export function NewsSection({ t }) {
  const { title, zh, href, items } = academicSections.news;
  const [expanded, setExpanded] = useState(false);
  const visibleNews = expanded ? items : items.slice(0, recentNewsCount);

  return <section id="news" className="news-section section-anchor" aria-labelledby="news-heading">
    <SectionHeading id="news-heading" title={t(title, zh)} href={href}>
      {items.length > recentNewsCount && <ListToggle expanded={expanded} controls="news-list" onToggle={() => setExpanded(value => !value)}>
        {expanded ? t('Show less', '收起') : t('Show all', '展开全部')}
      </ListToggle>}
    </SectionHeading>
    <NewsList id="news-list" items={visibleNews} t={t} bracketedDates />
  </section>;
}

export function WorkSection({ id, t, onPreview }) {
  const { title, zh, href, type, items, selectedItems } = academicSections[id];
  const [showAll, setShowAll] = useState(false);
  const listId = `${type}-list`;

  return <section id={id} className="work-section">
    <SectionHeading title={t(title, zh)} href={href}>
      <ListToggle expanded={showAll} controls={listId} onToggle={() => setShowAll(value => !value)}>
        {showAll ? t('Show selected', '显示精选') : t('Show all', '显示全部')}
      </ListToggle>
    </SectionHeading>
    <WorkList id={listId} className={type === 'project' ? 'project-grid' : 'work-list'}
      items={showAll ? items : selectedItems} type={type} t={t} onPreview={onPreview} />
  </section>;
}

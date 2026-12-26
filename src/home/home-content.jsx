import React from 'react';
import content from '../content.json';

const languages = ['en', 'zh'];
const { links } = content;

function Localized({ as: Element, className, children }) {
  return languages.map(lang => <Element key={lang} className={`${lang}-text${className ? ` ${className}` : ''}`}>
    {children(lang)}
  </Element>);
}

function ContentLink({ link, lang }) {
  return <a href={link.url}>{link[lang]}</a>;
}

function InlineText({ parts, lang }) {
  return parts.map((part, index) => <React.Fragment key={index}>
    {typeof part === 'string' ? part : part.link
      ? <ContentLink link={links[part.link]} lang={lang} />
      : <strong>{part.emphasis}</strong>}
  </React.Fragment>);
}

export function AboutContent() {
  return <Localized as="p">{lang => <InlineText parts={content.about[lang]} lang={lang} />}</Localized>;
}

export function ResearchContent() {
  const { summary, directions } = content.researchInterests;
  return <>
    <Localized as="p">{lang => <InlineText parts={summary[lang]} lang={lang} />}</Localized>
    <Localized as="ul">{lang => directions.map(({ title, description }) => <li key={title.en}>
      <strong>{title[lang]}</strong>{' '}{description[lang]}
    </li>)}</Localized>
  </>;
}

function TimelineRow({ period, children }) {
  return <div className="award-item">
    {typeof period === 'string'
      ? <span className="award-year">{period}</span>
      : <Localized as="span" className="award-year">{lang => period[lang]}</Localized>}
    <div className="award-desc">{children}</div>
  </div>;
}

export function AwardsContent() {
  return content.awards.map(({ year, title, url, highlight }) => <TimelineRow key={`${year}-${title.en}`} period={year}>
    <Localized as={highlight ? 'strong' : 'span'}>{lang => url
      ? <a href={url} target="_blank" rel="noopener noreferrer">{title[lang]}</a>
      : title[lang]}
    </Localized>
  </TimelineRow>);
}

function Advisors({ advisors, lang }) {
  const english = lang === 'en';
  return <small>
    {english ? 'Advisors: ' : '导师：'}
    {advisors.map(({ link, title }, index) => <React.Fragment key={link}>
      {index > 0 && (english ? ', ' : '、')}
      {english && `${title.en} `}
      <ContentLink link={links[link]} lang={lang} />
      {!english && title.zh}
    </React.Fragment>)}
  </small>;
}

export function EducationContent() {
  return content.education.map(({ period, degree, affiliations, advisors }) => <TimelineRow key={period.en} period={period}>
    <Localized as="div">{lang => <>
      <strong>{degree[lang]}</strong><br />
      {affiliations.map((link, index) => <React.Fragment key={link}>
        {index > 0 && (lang === 'en' ? ', ' : '，')}
        <ContentLink link={links[link]} lang={lang} />
      </React.Fragment>)}
      {advisors && <><br /><Advisors advisors={advisors} lang={lang} /></>}
    </>}</Localized>
  </TimelineRow>);
}

export function InternshipsContent() {
  return content.internships.map(({ period, role, company, organization }) => <TimelineRow key={period.en} period={period}>
    <Localized as="div">{lang => <>
      <strong>{role[lang]}</strong><br />
      <ContentLink link={company} lang={lang} />{' · '}{organization[lang]}
    </>}</Localized>
  </TimelineRow>);
}

function formatLastUpdated(date) {
  const [year, month] = date.split('-');
  const englishDate = new Intl.DateTimeFormat('en', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${date}-01T00:00:00Z`));
  return {
    en: `Last updated: ${englishDate}. `,
    zh: `最后更新：${year} 年 ${Number(month)} 月。`,
  };
}

export function HomeFooterContent() {
  const { slogan, lastUpdated, credits, acknowledgments } = content.footer;
  const updated = formatLastUpdated(lastUpdated);
  return <div className="home-content">
    <footer>
      <div className="footer-slogan" id="slogan">
        <Localized as="blockquote">{lang => slogan[lang].map(sentence => <p key={sentence}>{sentence}</p>)}</Localized>
      </div>
      <p><Localized as="span">{lang => <>
        {updated[lang]}<InlineText parts={credits[lang]} lang={lang} />
      </>}</Localized></p>
      <p><Localized as="span">{lang => <>
        <strong>{acknowledgments.title[lang]}</strong><InlineText parts={acknowledgments.text[lang]} lang={lang} />
      </>}</Localized></p>
    </footer>
  </div>;
}

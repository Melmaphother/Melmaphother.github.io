import React from 'react';
import { ArrowUpRight, Code2, Database, FileText, Globe, ImagePlus, Presentation, Trophy } from 'lucide-react';
import thumbnailDimensions from 'virtual:thumbnail-dimensions';
import { BibtexButton } from './bibtex-button.jsx';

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
const websiteLink = [Globe, 'Website', '项目主页'];
const workLinks = {
  pdf: [FileText, 'Paper', '论文'],
  code: [Code2, 'Code', '代码'],
  data: [Database, 'Data', '数据'],
  benchmark: [Database, 'Benchmark', '评测基准'],
  project: websiteLink,
  website: websiteLink,
  leaderboard: [Trophy, 'Leaderboard', '排行榜'],
  poster: [Presentation, 'Poster', '海报'],
  slides: [Presentation, 'Slides', '幻灯片'],
};
const shortMonths = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];
function formatMonth(date, t) {
  const [year, monthCode] = date.split('-');
  const month = Number(monthCode);
  return t(`${shortMonths[month - 1]} ${year}`, `${year} 年 ${month} 月`);
}

export function NewsList({ items, t, id, bracketedDates = false }) {
  return <ul id={id} className="news-list">
    {items.map(({ month, en, zh, highlight, highlightZh, url, highlights }) => {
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
        <time dateTime={month}>{bracketedDates ? `[${date}]` : date}</time>{' '}
        <span>{emphasized}{remaining}</span>
      </li>;
    })}
  </ul>;
}

function WorkCard({ item, type, t, onPreview, Title }) {
  const correspondingAuthorLabel = t('Corresponding Author', '通讯作者');
  const month = item.sortDate?.slice(0, 7);
  const src = item.thumbnail.startsWith('images/') ? `/${item.thumbnail}` : item.thumbnail;
  return <article className={`work-card ${type}`}>
    <div className="work-figure">
      {month && <time className="work-date" dateTime={month}>{formatMonth(month, t)}</time>}
      <button
        type="button"
        className="work-image"
        aria-label={t(`Enlarge figure: ${item.title}`, `查看大图：${item.title}`)}
        aria-haspopup="dialog"
        onClick={() => onPreview({ title: item.title, src })}
      >
        <img src={src} alt={item.title} loading="lazy" {...thumbnailDimensions[src]} />
        <span className="image-hint"><ImagePlus size={16} /></span>
      </button>
    </div>
    <div className="work-content">
      <div className="work-meta"><span className="venue-badge">{(item.award && t(item.award, item.awardZh || item.award)) || (type === 'publication' ? t('Preprint', '预印本') : t('Open source', '开源项目'))}</span></div>
      <Title className="work-title">{item.title}</Title>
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
      <div className="work-links">
        {Object.entries(item.links || {}).map(([key, href]) => {
          const [Icon, en, zh] = workLinks[key] || [Globe, key, key];
          return <a key={key} href={href} target="_blank" rel="noreferrer"><Icon size={14} aria-hidden="true" />{t(en, zh)}</a>;
        })}
        {type === 'publication' && <BibtexButton publication={item} t={t} />}
      </div>
    </div>
  </article>;
}

export function WorkList({ items, type, t, onPreview, titleTag = 'h3', id, className }) {
  return <div id={id} className={className}>
    {items.map(item => <WorkCard key={item.title} item={item} type={type} t={t} onPreview={onPreview} Title={titleTag} />)}
  </div>;
}

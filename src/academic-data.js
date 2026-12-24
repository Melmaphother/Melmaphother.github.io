import newsData from './news.json';
import publicationsData from './publications.json';
import projectsData from './projects.json';

const news = [...newsData].sort((a, b) => b.month.localeCompare(a.month));
const publications = [...publicationsData.publications]
  .sort((a, b) => (b.sortDate ?? '').localeCompare(a.sortDate ?? ''));
const projects = projectsData.projects;

export const academicSections = {
  news: {
    title: 'News', zh: '动态', href: '/news/', items: news,
  },
  publications: {
    title: 'Publications', zh: '论文与研究', href: '/publications/', type: 'publication', items: publications,
    selectedItems: publications.filter(paper => paper.selected === 1)
      .sort((a, b) => (a.selectedOrder ?? Infinity) - (b.selectedOrder ?? Infinity)),
  },
  projects: {
    title: 'Projects and Competitions', zh: '项目与竞赛', href: '/projects/', type: 'project', items: projects,
    selectedItems: projects.filter(project => project.selected === 1),
  },
};

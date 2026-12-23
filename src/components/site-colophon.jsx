import React from 'react';
import { Github } from 'lucide-react';

export function SiteColophon({ t = en => en }) {
  return <div className="footer-colophon">
    <span>© {new Date().getFullYear()} {t('Daoyu Wang', '王道宇')}</span>
    <span>
      <a href="https://github.com/Melmaphother/Melmaphother.github.io" target="_blank" rel="noreferrer">
        {t('View source', '查看源码')}<Github size={13} aria-hidden="true" />
      </a>
    </span>
  </div>;
}

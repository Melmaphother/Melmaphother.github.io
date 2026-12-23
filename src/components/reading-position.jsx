import React, { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { FloatingControlSurface } from './more-works.jsx';

export function ReadingPosition({ t }) {
  const [area, setArea] = useState('top');
  const [savedPosition, setSavedPosition] = useState(null);

  useEffect(() => {
    const update = () => {
      const y = window.scrollY;
      setArea(y <= 1 ? 'top' : y > 80 ? 'article' : 'near-top');
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (area !== 'article' && savedPosition === null) return null;
  const canReturn = area === 'top' && savedPosition !== null;
  const Icon = canReturn ? ArrowDown : ArrowUp;
  const label = canReturn ? t('Return to reading position', '回到刚才的阅读位置') : t('Back to top', '回到顶部');

  function togglePosition() {
    if (!canReturn) setSavedPosition(window.scrollY);
    const destination = canReturn ? savedPosition : 0;
    const lenis = Lenis.get(document.documentElement);
    if (lenis) lenis.scrollTo(destination);
    else window.scrollTo({ top: destination, behavior: 'auto' });
  }

  return <FloatingControlSurface className="reading-position-surface">
    <button type="button" className="tools-trigger" aria-label={label} onClick={togglePosition}>
      <Icon size={20} aria-hidden="true" />
      <span className="tools-trigger-label" aria-hidden="true"><span>{label}</span></span>
    </button>
  </FloatingControlSurface>;
}

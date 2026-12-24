import React, { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { FloatingControlSurface } from './more-works.jsx';

export function ReadingPosition({ t }) {
  const [area, setArea] = useState('top');
  const [savedPosition, setSavedPosition] = useState(null);
  const [destination, setDestination] = useState(null);

  useEffect(() => {
    const update = () => {
      const y = window.scrollY;
      setArea(y <= 1 ? 'top' : y > 80 ? 'article' : 'near-top');
      setDestination(target => target !== null && Math.abs(y - target) <= 1 ? null : target);
    };
    const resumeTracking = () => setDestination(null);
    const onScrollEnd = event => {
      if (event.target !== document && event.target !== window) return;
      if (Lenis.get(document.documentElement)?.isScrolling === 'smooth') return;
      update();
      resumeTracking();
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('scrollend', onScrollEnd);
    window.addEventListener('wheel', resumeTracking, { passive: true });
    window.addEventListener('touchmove', resumeTracking, { passive: true });
    window.addEventListener('hashchange', resumeTracking);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('scrollend', onScrollEnd);
      window.removeEventListener('wheel', resumeTracking);
      window.removeEventListener('touchmove', resumeTracking);
      window.removeEventListener('hashchange', resumeTracking);
    };
  }, []);

  if (area !== 'article' && savedPosition === null) return null;
  // During a jump, show the action that reverses the requested direction.
  const canReturn = savedPosition !== null && (destination === null ? area === 'top' : destination === 0);
  const Icon = canReturn ? ArrowDown : ArrowUp;
  const label = canReturn ? t('Return to reading position', '回到刚才的阅读位置') : t('Back to top', '回到顶部');

  function togglePosition() {
    const y = window.scrollY;
    const root = document.documentElement;
    const top = canReturn ? Math.min(savedPosition, root.scrollHeight - root.clientHeight) : 0;
    if (!canReturn && destination === null) setSavedPosition(y);
    setDestination(Math.abs(y - top) <= 1 ? null : top);

    const lenis = Lenis.get(root);
    if (lenis) {
      if (destination !== null) lenis.reset();
      lenis.scrollTo(top);
    } else {
      window.scrollTo({ top, behavior: 'auto' });
    }
  }

  return <FloatingControlSurface className="reading-position-surface">
    <button type="button" className="tools-trigger" aria-label={label} onClick={togglePosition}>
      <Icon size={20} aria-hidden="true" />
      <span className="tools-trigger-label" aria-hidden="true"><span>{label}</span></span>
    </button>
  </FloatingControlSurface>;
}

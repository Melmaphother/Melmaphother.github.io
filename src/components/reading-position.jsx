import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { ArrowUp } from 'lucide-react';
import { FloatingControlSurface } from './more-works.jsx';

const arrivalTolerance = 0.5;

export function ReadingPosition({ t }) {
  const [area, setArea] = useState('top');
  const [savedPosition, setSavedPosition] = useState(null);
  const [jump, setJump] = useState(null);
  const activeLabel = useRef(null);
  const visible = area === 'article' || savedPosition !== null;
  const canReturn = savedPosition !== null && (jump ? jump.nearTarget === (jump.target === 0) : area === 'top');
  const topLabel = t('Back to top', '回到顶部');
  const returnLabel = t('Return to reading position', '回到刚才的阅读位置');

  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const y = window.scrollY;
      setArea(y <= 1 ? 'top' : y > 80 ? 'article' : 'near-top');
      setJump(current => {
        if (!current) return null;
        const reachableTarget = Math.min(current.target, root.scrollHeight - root.clientHeight);
        const remaining = Math.abs(y - reachableTarget);
        if (remaining <= arrivalTolerance) return null;
        if (!current.nearTarget && remaining <= current.switchDistance) return { ...current, nearTarget: true };
        return current;
      });
    };
    const resumeTracking = () => setJump(null);
    const onScrollEnd = event => {
      if (event.target !== document && event.target !== window) return;
      if (Lenis.get(root)?.isScrolling === 'smooth') return;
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

  useLayoutEffect(() => {
    if (!visible) return;

    const label = activeLabel.current;
    const container = label.parentElement;
    const measure = () => {
      const width = Math.ceil(label.getBoundingClientRect().width);
      container.style.setProperty('--reading-label-width', `${width}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(label);
    return () => observer.disconnect();
  }, [visible, canReturn]);

  if (!visible) return null;

  function togglePosition() {
    if (jump && !jump.nearTarget) return;

    const y = window.scrollY;
    const root = document.documentElement;
    const top = canReturn ? Math.min(savedPosition, root.scrollHeight - root.clientHeight) : 0;
    const distance = Math.abs(y - top);
    if (!canReturn && !jump) setSavedPosition(y);
    setJump(distance <= arrivalTolerance ? null : {
      target: top,
      switchDistance: Math.min(16, distance * 0.1),
      nearTarget: false,
    });

    const lenis = Lenis.get(root);
    if (lenis) {
      if (jump) lenis.reset();
      lenis.scrollTo(top);
    } else {
      window.scrollTo({ top, behavior: 'auto' });
    }
  }

  return <FloatingControlSurface className="reading-position-surface">
    <button type="button" className="tools-trigger" aria-label={canReturn ? returnLabel : topLabel} data-return={canReturn ? '' : undefined} onClick={togglePosition}>
      <ArrowUp size={20} aria-hidden="true" />
      <span className="reading-position-label" aria-hidden="true">
        <span ref={canReturn ? null : activeLabel} data-active={canReturn ? undefined : ''}>
          <span className="reading-position-full-label">{topLabel}</span>
          <span className="reading-position-touch-label">{t('Top', '回顶')}</span>
        </span>
        <span ref={canReturn ? activeLabel : null} data-active={canReturn ? '' : undefined}>
          <span className="reading-position-full-label">{returnLabel}</span>
          <span className="reading-position-touch-label">{t('Return', '返回原处')}</span>
        </span>
      </span>
    </button>
  </FloatingControlSurface>;
}

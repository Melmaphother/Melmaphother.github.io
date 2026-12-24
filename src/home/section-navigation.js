import { useEffect, useRef, useState } from 'react';
import { sections } from '../components/site-header.jsx';

export function useSectionNavigation() {
  const [activeSection, setActiveSection] = useState('about');
  const pendingSection = useRef(null);
  const detailsRef = useRef(null);

  function selectSection(event, id) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    pendingSection.current = id;
    setActiveSection(id);
  }

  useEffect(() => {
    let frame = 0;
    const updateActive = () => {
      frame = 0;
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      let current = 'about';
      if (scrollTop > 0 && scrollHeight - clientHeight - scrollTop <= 2) {
        current = sections.at(-1)[0];
      } else if (scrollTop > 0) {
        const boundary = Math.max(110, window.innerHeight * 0.18);
        sections.forEach(([id]) => {
          const node = document.getElementById(id);
          if (node && node.getBoundingClientRect().top <= boundary) current = id;
        });
      }
      // Keep the clicked section highlighted while the page passes other sections.
      if (pendingSection.current && pendingSection.current !== current) return;
      pendingSection.current = null;
      setActiveSection(current);
    };
    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(updateActive);
    };
    const resumeTracking = () => {
      if (!pendingSection.current) return;
      pendingSection.current = null;
      scheduleUpdate();
    };
    const onHashChange = () => {
      if (window.location.hash.slice(1) !== pendingSection.current) resumeTracking();
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('scrollend', resumeTracking);
    window.addEventListener('wheel', resumeTracking, { passive: true });
    window.addEventListener('touchmove', resumeTracking, { passive: true });
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('resize', scheduleUpdate);
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(detailsRef.current);
    updateActive();
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('scrollend', resumeTracking);
      window.removeEventListener('wheel', resumeTracking);
      window.removeEventListener('touchmove', resumeTracking);
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('resize', scheduleUpdate);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return { activeSection, selectSection, detailsRef };
}

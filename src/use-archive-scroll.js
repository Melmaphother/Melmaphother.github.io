import { useLayoutEffect } from 'react';

export function useArchiveScroll() {
  useLayoutEffect(() => {
    // A rebuilt archive may have been empty when the browser restored the entry.
    const saved = history.state?.archiveScrollY;
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward' && Number.isFinite(saved)) {
      window.scrollTo({ top: saved, behavior: 'instant' });
    }

    function saveScroll() {
      history.replaceState({ ...history.state, archiveScrollY: window.scrollY }, '');
    }
    window.addEventListener('pagehide', saveScroll);
    return () => window.removeEventListener('pagehide', saveScroll);
  }, []);
}

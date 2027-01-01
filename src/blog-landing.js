// Inlined in article HTML so deep links can land before the app loads.
(() => {
  const backForward = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  const savedScroll = history.state?.archiveScrollY;
  const restoreScroll = backForward && Number.isFinite(savedScroll);
  if (backForward && !restoreScroll) return;

  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    // Malformed fragments do not prevent restoring a saved position.
  }
  if (!id && !restoreScroll) return;

  const html = document.documentElement;
  html.dataset.blogLanding = '';
  document.addEventListener('readystatechange', () => {
    const root = document.getElementById('root');
    const fallback = root.querySelector('[data-blog-fallback]');
    const observer = new MutationObserver(land);

    async function land() {
      // The static article may be hidden when the reader chose another language.
      const language = html.dataset.siteLanguage;
      if (fallback?.isConnected && language && fallback.dataset.blogFallback !== language) return;
      observer.disconnect();
      try {
        const target = id && document.getElementById(id);
        if (restoreScroll || target) {
          // Resolve layout before waiting for the KaTeX fonts above the landing point.
          root.getBoundingClientRect();
          await document.fonts.ready;
          if (restoreScroll) window.scrollTo({ top: savedScroll, behavior: 'instant' });
          else document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
        }
      } finally {
        delete html.dataset.blogLanding;
      }
    }

    observer.observe(root, { childList: true });
    observer.observe(html, { attributes: true, attributeFilter: ['data-site-language'] });
    land();
  }, { once: true });
})();

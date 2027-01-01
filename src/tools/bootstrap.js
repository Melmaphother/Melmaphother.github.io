// Inlined in each tool's <head> by Vite.
(() => {
  const root = document.documentElement;
  try {
    if (localStorage.getItem('site-theme') === 'dark') root.dataset.theme = 'dark';
    if (localStorage.getItem('homepage-language') !== 'zh') return;
  } catch {
    return;
  }

  // The first readyState change follows HTML parsing and precedes deferred modules.
  root.lang = 'zh-CN';
  root.style.visibility = 'hidden';
  document.addEventListener('readystatechange', () => {
    try {
      for (const attribute of ['', 'aria-label', 'alt', 'title', 'placeholder', 'content']) {
        const suffix = attribute ? `-${attribute}` : '';
        for (const node of document.querySelectorAll(`[data-zh${suffix}]`)) {
          const en = attribute ? node.getAttribute(attribute) : node.textContent;
          node.setAttribute(`data-en${suffix}`, en);
          const zh = node.getAttribute(`data-zh${suffix}`);
          if (attribute) node.setAttribute(attribute, zh);
          else node.textContent = zh;
        }
      }
    } finally {
      root.style.removeProperty('visibility');
    }
  }, { once: true });
})();

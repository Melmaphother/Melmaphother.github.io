import { getSiteLanguage, subscribeToSiteLanguage } from '../language.js';

const localizedNodes = new Map();
const localizedAttributes = ['aria-label', 'alt', 'title', 'placeholder', 'content'];

export function toolText(en, zh) {
  return getSiteLanguage() === 'zh' ? zh : en;
}

function applyCopy(node, attribute, text) {
  if (attribute) {
    if (node.getAttribute(attribute) !== text) node.setAttribute(attribute, text);
  } else if (node.textContent !== text) {
    node.textContent = text;
  }
}

export function setToolText(node, en, zh, attribute = '') {
  if (!localizedNodes.has(node)) localizedNodes.set(node, new Map());
  localizedNodes.get(node).set(attribute, [en, zh]);
  applyCopy(node, attribute, toolText(en, zh));
}

export function localizeTool() {
  // The inline bootstrap saves English in data-en* on Chinese loads.
  // A tool may have already replaced a static value with a live one.
  for (const node of document.querySelectorAll('[data-zh]')) {
    if (localizedNodes.get(node)?.has('')) continue;
    setToolText(node, node.dataset.en ?? node.textContent, node.dataset.zh);
  }
  for (const attribute of localizedAttributes) {
    const chinese = `data-zh-${attribute}`;
    for (const node of document.querySelectorAll(`[${chinese}]`)) {
      if (localizedNodes.get(node)?.has(attribute)) continue;
      const en = node.getAttribute(`data-en-${attribute}`) ?? node.getAttribute(attribute);
      setToolText(node, en, node.getAttribute(chinese), attribute);
    }
  }

  let lang = getSiteLanguage();
  subscribeToSiteLanguage(() => {
    const nextLang = getSiteLanguage();
    if (lang === nextLang) return;
    lang = nextLang;

    for (const [node, entries] of localizedNodes) {
      for (const [attribute, [en, zh]] of entries) {
        applyCopy(node, attribute, lang === 'zh' ? zh : en);
      }
    }
  });
}

export function showToolToast(en, zh, icon = '✅') {
  const message = en ? [en, zh] : null;
  document.dispatchEvent(new CustomEvent('tool-toast', { detail: { message, icon } }));
}

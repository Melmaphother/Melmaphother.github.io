import React, { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Check, Copy, Quote } from 'lucide-react';
import Lenis from 'lenis';
import { formatBibtex } from '../bibtex.js';
import { Button } from './button';
import { PreviewDialog } from './preview-dialog.jsx';

export function BibtexButton({ publication, t }) {
  const field = useRef(null);
  const resetTimer = useRef(null);
  const [copyState, setCopyState] = useState('idle');
  const copied = copyState === 'copied';
  const CopyIcon = copied ? Check : Copy;
  const copyLabel = copied ? t('Copied', '已复制') : t('Copy', '复制');
  const bibtex = formatBibtex(publication);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  async function copyBibtex() {
    const source = field.current;
    if (!source) return;

    try {
      await navigator.clipboard.writeText(bibtex);
      if (field.current !== source) return;
      clearTimeout(resetTimer.current);
      setCopyState('copied');
      resetTimer.current = setTimeout(() => setCopyState('idle'), 1500);
    } catch {
      if (field.current !== source) return;
      clearTimeout(resetTimer.current);
      source.focus({ preventScroll: true });
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(source);
      selection?.removeAllRanges();
      selection?.addRange(range);
      setCopyState('manual');
    }
  }

  return <Dialog.Root onOpenChange={open => {
    clearTimeout(resetTimer.current);
    if (open) {
      Lenis.get(document.documentElement)?.reset();
      setCopyState('idle');
    }
  }}>
    <Dialog.Trigger className="bibtex-trigger"><Quote size={14} aria-hidden="true" />BibTeX</Dialog.Trigger>
    <PreviewDialog title="BibTeX" closeLabel={t('Close BibTeX', '关闭 BibTeX')} className="bibtex-dialog">
      <pre ref={field} className="bibtex-source" role="region" aria-label={t('BibTeX citation', 'BibTeX 引用')} dir="ltr" tabIndex={0}>{bibtex}</pre>
      <div className="bibtex-actions">
        <span className={copied ? 'sr-only' : 'bibtex-status'} role="status">
          {copied && copyLabel}
          {copyState === 'manual' && t('Copy the selected text manually.', '请手动复制已选中的文本。')}
        </span>
        <Button size="sm" className="bibtex-copy" aria-label={copied ? copyLabel : t('Copy BibTeX', '复制 BibTeX')} onClick={copyBibtex}>
          <CopyIcon size={16} aria-hidden="true" />{copyLabel}
        </Button>
      </div>
    </PreviewDialog>
  </Dialog.Root>;
}

import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import Lenis from 'lenis';
import { PreviewDialog } from './preview-dialog.jsx';

export function useImagePreview() {
  const [preview, setPreview] = useState(null);

  function openPreview(image) {
    Lenis.get(document.documentElement)?.reset();
    setPreview(image);
  }

  return { preview, openPreview, closePreview: () => setPreview(null) };
}

export function ImagePreview({ image, onClose, t }) {
  return <Dialog.Root open={Boolean(image)} onOpenChange={open => { if (!open) onClose(); }}>
    <PreviewDialog title={image?.title} closeLabel={t('Close image', '关闭图片')}>
      {image && <img className="preview-image" src={image.src} alt={image.title} />}
    </PreviewDialog>
  </Dialog.Root>;
}

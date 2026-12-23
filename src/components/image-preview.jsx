import React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { LiquiGlass } from '@liqui-design/glass';
import { X } from 'lucide-react';
import { getNavigationGlass } from '../glass-theme.js';
import { useDarkTheme } from '../theme.js';
import { Button } from './button';

export function ImagePreview({ image, onClose, t }) {
  const dark = useDarkTheme();
  const glass = getNavigationGlass(dark);
  return <Dialog.Root open={Boolean(image)} onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="dialog-backdrop" data-lenis-prevent="" />
      <Dialog.Popup
        aria-describedby={undefined}
        data-lenis-prevent=""
        render={<LiquiGlass className="surface image-dialog" elevated blur={0.35} {...glass} radius={27} frost={dark ? 0.46 : 0.17} />}
      >
        <div className="dialog-header">
          <Dialog.Title className="preview-title">{image?.title}</Dialog.Title>
          <Dialog.Close
            nativeButton={false}
            render={<Button size="sm" glass={{ radius: 100, bezel: 8 }} className="dialog-close-button" />}
            aria-label={t('Close image', '关闭图片')}
          >
            <X size={21} />
          </Dialog.Close>
        </div>
        {image && <img className="preview-image" src={image.src} alt={image.title} />}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}

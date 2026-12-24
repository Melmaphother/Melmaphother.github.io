import React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { LiquiGlass } from '@liqui-design/glass';
import { X } from 'lucide-react';
import { getNavigationGlass } from '../glass-theme.js';
import { useDarkTheme } from '../theme.js';
import { Button } from './button';

export function PreviewDialog({ title, closeLabel, className = '', children }) {
  const dark = useDarkTheme();
  return <Dialog.Portal>
    <Dialog.Backdrop className="dialog-backdrop" data-lenis-prevent="" />
    <Dialog.Popup
      aria-describedby={undefined}
      data-lenis-prevent=""
      render={<LiquiGlass className={`surface image-dialog ${className}`} elevated blur={0.35} {...getNavigationGlass(dark)} radius={27} frost={dark ? 0.46 : 0.17} />}
    >
      <div className="dialog-header">
        <Dialog.Title className="preview-title">{title}</Dialog.Title>
        <Dialog.Close
          nativeButton={false}
          render={<Button size="sm" glass={{ radius: 100, bezel: 8 }} className="dialog-close-button" />}
          aria-label={closeLabel}
        >
          <X size={21} />
        </Dialog.Close>
      </div>
      {children}
    </Dialog.Popup>
  </Dialog.Portal>;
}

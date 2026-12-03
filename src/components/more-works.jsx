import React from 'react';
import { Popover } from '@base-ui/react/popover';
import { LiquiGlass } from '@liqui-design/glass';
import { ArrowUpRight, Check, FileText, ImageMinus, QrCode } from 'lucide-react';
import { useDarkTheme } from '../theme.js';
import './more-works.css';

export const tools = [
  ['nanobanana-peel', 'Nanobanana Peel', 'AI image background removal', 'AI 图像增加背景透明', ImageMinus],
  ['texpurify', 'TexPurify', 'A cleaner canvas for LaTeX', '清除 LaTeX 文本格式', FileText],
  ['qrstamp', 'QRStamp', 'Make a QR code your own', '定制你的专属二维码', QrCode],
];

export function MoreWorksPanel({ t = en => en, currentTool }) {
  const dark = useDarkTheme();
  const panelGlass = dark ? { material: 'frost', saturation: 0 } : {};
  return <Popover.Portal>
    <Popover.Positioner
      positionMethod="fixed"
      side={currentTool ? 'bottom' : 'top'}
      align="end"
      sideOffset={currentTool ? 12 : 14}
      collisionPadding={18}
      className="tools-positioner"
    >
      <Popover.Popup render={<LiquiGlass className="tools-panel" elevated radius={26} bezel={20} refraction={55} blur={0.35} {...panelGlass} />}>
        <Popover.Title className="tools-title">{t('More Works', '更多工具')}</Popover.Title>
        <Popover.Description className="tools-subtitle">{t('A few things I have built.', '我做的一些小作品。')}</Popover.Description>
        {tools.map(([slug, title, en, zh, Icon]) => {
          const current = slug === currentTool;
          const EndIcon = current ? Check : ArrowUpRight;
          return <a
            key={slug}
            href={`/${slug}/`}
            className="tool-link"
            aria-current={current ? 'page' : undefined}
            target={currentTool ? undefined : '_blank'}
            rel={currentTool ? undefined : 'noreferrer'}
          >
            <span className="tool-icon"><Icon size={22} aria-hidden="true" /></span>
            <div><strong>{title}</strong><span>{t(en, zh)}</span></div>
            <EndIcon size={17} aria-hidden="true" />
          </a>;
        })}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>;
}

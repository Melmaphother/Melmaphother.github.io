import React from 'react';
import { Popover } from '@base-ui/react/popover';
import { LiquiGlass } from '@liqui-design/glass';
import { ArrowUpRight, Check, FlaskConical } from 'lucide-react';
import { useDarkTheme } from '../theme.js';
import { tools, toolUrl } from '../tools/catalog.js';

export function FloatingControlSurface({ children, className = '' }) {
  const dark = useDarkTheme();
  const glass = dark ? { material: 'frost', saturation: 0 } : {};
  return <LiquiGlass className={`surface tools-trigger-surface ${className}`} elevated radius={100} bezel={12} refraction={48} blur={0.35} {...glass}>
    {children}
  </LiquiGlass>;
}

export function FloatingMoreWorks({ t = en => en, currentTool, additionalOffset = 0 }) {
  const label = t('More works', '更多作品');

  return <Popover.Root>
    <FloatingControlSurface>
      <Popover.Trigger
        className="tools-trigger"
        aria-label={label}
      >
        <FlaskConical size={20} aria-hidden="true" />
        <span className="tools-trigger-label" aria-hidden="true"><span>{label}</span></span>
      </Popover.Trigger>
    </FloatingControlSurface>
    <MoreWorksPanel t={t} currentTool={currentTool} additionalOffset={additionalOffset} />
  </Popover.Root>;
}

function MoreWorksPanel({ t, currentTool, additionalOffset }) {
  const dark = useDarkTheme();
  const panelGlass = dark ? { material: 'frost', saturation: 0 } : {};
  return <Popover.Portal>
    <Popover.Positioner
      positionMethod="fixed"
      side="top"
      align="end"
      sideOffset={14 + additionalOffset}
      collisionAvoidance={additionalOffset > 0 ? { side: 'none', align: 'shift' } : undefined}
      collisionPadding={18}
      className="tools-positioner"
    >
      <Popover.Popup data-lenis-prevent="" render={<LiquiGlass className="tools-panel" elevated radius={26} bezel={20} refraction={55} blur={0.35} {...panelGlass} />}>
        <Popover.Title className="tools-title">
          <a href="/works/">{t('More Works', '更多作品')}<ArrowUpRight size={17} aria-hidden="true" /></a>
        </Popover.Title>
        <Popover.Description className="tools-subtitle">{t('A few things I have built.', '我做的一些小工具')}</Popover.Description>
        {tools.map(({ slug, name, shortDescription, Icon }) => {
          const current = slug === currentTool;
          const EndIcon = current ? Check : ArrowUpRight;
          return <a
            key={slug}
            href={toolUrl(slug)}
            className="tool-link"
            data-tool={slug}
            aria-current={current ? 'page' : undefined}
            target={currentTool ? undefined : '_blank'}
            rel={currentTool ? undefined : 'noreferrer'}
          >
            <span className="tool-icon"><Icon size={22} aria-hidden="true" /></span>
            <div><strong>{name}</strong><span>{t(...shortDescription)}</span></div>
            <EndIcon size={17} aria-hidden="true" />
          </a>;
        })}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>;
}

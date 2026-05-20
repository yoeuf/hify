import React, { useEffect } from 'react';
import { CARD_THEMES } from './card';

export const ROW_THEMES = CARD_THEMES;
export type RowThemeName = keyof typeof ROW_THEMES;

export const ROW_DEFAULTS = {
  radius:   14,
  surfaceL: 0.98,
  surfaceC: 0.003,
  surfaceH: 255,
  contrast: 0.01,
};

const ROW_STYLE = `
  .mr-stage{
    display: block;
    isolation: isolate;
    width: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .mr-row{
    position: relative;
    border-radius: var(--mr-radius, 14px);
    background: linear-gradient(
      to right,
      oklch(calc(var(--mr-L) + var(--mr-contrast)) var(--mr-C) var(--mr-H)) 0%,
      oklch(var(--mr-L) var(--mr-C) var(--mr-H)) 100%
    );
    border: 1px solid rgba(0,0,0,.11);
    box-shadow:
      0 1px 0 rgba(255,255,255,.6) inset,
      0 2px 10px -10px rgba(0,0,0,.65);
    overflow: hidden;
    cursor: pointer;
    transition: box-shadow .2s ease, border-color .2s ease;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .mr-row:hover{
    border-color: rgba(0,0,0,.18);
    box-shadow:
      0 1px 0 rgba(255,255,255,.6) inset,
      0 4px 18px -18px rgba(0,0,0,.85);
  }
  .mr-stage:focus, .mr-stage:focus-visible,
  .mr-row:focus, .mr-row:focus-visible { outline: none; }
  .mr-content{
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
`;

export interface RowProps {
  height?: number;
  width?: number | string;
  children?: React.ReactNode;
  theme?: RowThemeName | { L?: number; C?: number; H?: number };
  config?: Partial<typeof ROW_DEFAULTS>;
  style?: React.CSSProperties;
  className?: string;
  onClick?: () => void;
}

export function Row({
  height = 80, width, children,
  theme, config = {}, style = {}, className = '', onClick,
}: RowProps) {
  let themeOverrides: Partial<typeof ROW_DEFAULTS> = {};
  if (typeof theme === 'string' && ROW_THEMES[theme as RowThemeName]) {
    const t = ROW_THEMES[theme as RowThemeName];
    themeOverrides = { surfaceL: t.L, surfaceC: t.C, surfaceH: t.H };
  } else if (theme && typeof theme === 'object') {
    const t = theme as { L?: number; C?: number; H?: number };
    if (t.L != null) themeOverrides.surfaceL = t.L;
    if (t.C != null) themeOverrides.surfaceC = t.C;
    if (t.H != null) themeOverrides.surfaceH = t.H;
  }

  const cfg = { ...ROW_DEFAULTS, ...themeOverrides, ...config };

  useEffect(() => {
    let el = document.getElementById('mr-row-style') as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = 'mr-row-style'; document.head.appendChild(el); }
    el.textContent = ROW_STYLE;
  }, []);

  const cssVars = {
    '--mr-radius':   cfg.radius + 'px',
    '--mr-L':        String(cfg.surfaceL),
    '--mr-C':        String(cfg.surfaceC),
    '--mr-H':        String(cfg.surfaceH),
    '--mr-contrast': String(cfg.contrast),
  } as React.CSSProperties;

  return (
    <div
      className={'mr-stage ' + className}
      style={{ width: width ?? '100%', height, ...cssVars, ...style }}
      onClick={onClick}
    >
      <div className="mr-row" style={{ width: '100%', height, flex: 1, minHeight: 0 }}>
        <div className="mr-content">{children}</div>
      </div>
    </div>
  );
}

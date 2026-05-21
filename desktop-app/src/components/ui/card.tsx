import React, { useEffect } from 'react';

export const CARD_THEMES = {
  graphite:  { L: 0.18, C: 0.006, H: 255 },
  obsidian:  { L: 0.14, C: 0.01,  H: 285 },
  bone:      { L: 0.92, C: 0.008, H: 80  },
  porcelain: { L: 0.98, C: 0.004, H: 250 },
  white:     { L: 1.0,  C: 0,     H: 0   },
  cobalt:    { L: 0.32, C: 0.12,  H: 255 },
  emerald:   { L: 0.36, C: 0.10,  H: 165 },
  plum:      { L: 0.30, C: 0.11,  H: 320 },
  rust:      { L: 0.42, C: 0.13,  H: 40  },
  sand:      { L: 0.78, C: 0.04,  H: 75  },
  ocean:     { L: 0.28, C: 0.08,  H: 220 },
} as const;

export type CardThemeName = keyof typeof CARD_THEMES;

export const CARD_DEFAULTS = {
  radius:   22,
  surfaceL: 0.97,
  surfaceC: 0.004,
  surfaceH: 255,
  contrast: 0.02,
};

const CARD_STYLE = `
  .hify-stage{
    isolation: isolate;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: var(--hify-radius, 22px);
  }
  .hify-card{
    position: relative;
    border-radius: var(--hify-radius, 22px);
    background: linear-gradient(
      160deg,
      oklch(calc(var(--hify-L) + var(--hify-contrast)) var(--hify-C) var(--hify-H)) 0%,
      oklch(var(--hify-L) var(--hify-C) var(--hify-H)) 100%
    );
    border: 1px solid rgba(0,0,0,.13);
    box-shadow:
      0 1px 0 rgba(255,255,255,.6) inset,
      0 4px 14px -14px rgba(0,0,0,.75),
      0 2px 6px -6px rgba(0,0,0,.4);
    overflow: hidden;
    transition: box-shadow .2s ease, border-color .2s ease;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .hify-card:not(.hify-card--static){
    cursor: pointer;
  }
  .hify-stage:focus, .hify-stage:focus-visible,
  .hify-card:focus, .hify-card:focus-visible { outline: none; }
  .hify-card:not(.hify-card--static):hover{
    border-color: rgba(0,0,0,.20);
    box-shadow:
      0 1px 0 rgba(255,255,255,.6) inset,
      0 10px 28px -28px rgba(0,0,0,.9),
      0 4px 12px -12px rgba(0,0,0,.55);
  }
  .hify-content{
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
`;

export interface CardProps {
  width?: string | number;
  height?: string | number;
  children?: React.ReactNode;
  theme?: CardThemeName | { L?: number; C?: number; H?: number };
  config?: Partial<typeof CARD_DEFAULTS>;
  style?: React.CSSProperties;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  interactive?: boolean;
}

export function Card({
  width = 320, height = 420, children,
  theme, config = {}, style = {}, className = '', onClick,
  interactive = true,
}: CardProps) {
  let themeOverrides: Partial<typeof CARD_DEFAULTS> = {};
  if (typeof theme === 'string' && CARD_THEMES[theme as CardThemeName]) {
    const t = CARD_THEMES[theme as CardThemeName];
    themeOverrides = { surfaceL: t.L, surfaceC: t.C, surfaceH: t.H };
  } else if (theme && typeof theme === 'object') {
    const t = theme as { L?: number; C?: number; H?: number };
    if (t.L != null) themeOverrides.surfaceL = t.L;
    if (t.C != null) themeOverrides.surfaceC = t.C;
    if (t.H != null) themeOverrides.surfaceH = t.H;
  }

  const cfg = { ...CARD_DEFAULTS, ...themeOverrides, ...config };

  useEffect(() => {
    let el = document.getElementById('hify-card-style') as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = 'hify-card-style'; document.head.appendChild(el); }
    el.textContent = CARD_STYLE;
  }, []);

  const cssVars = {
    '--hify-radius':   cfg.radius + 'px',
    '--hify-L':        String(cfg.surfaceL),
    '--hify-C':        String(cfg.surfaceC),
    '--hify-H':        String(cfg.surfaceH),
    '--hify-contrast': String(cfg.contrast),
  } as React.CSSProperties;

  const isInteractive = interactive && !!onClick;

  return (
    <div
      className={'hify-stage ' + className}
      style={{ width, height, ...cssVars, ...style }}
      onClick={onClick}
    >
      <div 
        className={`hify-card ${!isInteractive ? 'hify-card--static' : ''}`}
        style={{ width, height, flex: height === '100%' ? 1 : undefined, minHeight: 0 }}
      >
        <div className="hify-content">{children}</div>
      </div>
    </div>
  );
}

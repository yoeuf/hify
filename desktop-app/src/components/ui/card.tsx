import React, { useEffect } from 'react';

export const CARD_THEMES = {
  graphite:  { L: 0.18, C: 0.006, H: 255 },
  obsidian:  { L: 0.14, C: 0.01,  H: 285 },
  bone:      { L: 0.92, C: 0.008, H: 80  },
  porcelain: { L: 0.96, C: 0.004, H: 250 },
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
  .mc-stage{
    display: block;
    isolation: isolate;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .mc-card{
    position: relative;
    border-radius: var(--mc-radius, 22px);
    background: linear-gradient(
      160deg,
      oklch(calc(var(--mc-L) + var(--mc-contrast)) var(--mc-C) var(--mc-H)) 0%,
      oklch(var(--mc-L) var(--mc-C) var(--mc-H)) 100%
    );
    border: 1px solid rgba(0,0,0,.13);
    box-shadow:
      0 1px 0 rgba(255,255,255,.6) inset,
      0 4px 14px -14px rgba(0,0,0,.75),
      0 2px 6px -6px rgba(0,0,0,.4);
    overflow: hidden;
    cursor: pointer;
    transition: box-shadow .2s ease, border-color .2s ease;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .mc-card:hover{
    border-color: rgba(0,0,0,.20);
    box-shadow:
      0 1px 0 rgba(255,255,255,.6) inset,
      0 10px 28px -28px rgba(0,0,0,.9),
      0 4px 12px -12px rgba(0,0,0,.55);
  }
  .mc-content{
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
  onClick?: () => void;
}

export function Card({
  width = 320, height = 420, children,
  theme, config = {}, style = {}, className = '', onClick,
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
    let el = document.getElementById('mc-card-style') as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = 'mc-card-style'; document.head.appendChild(el); }
    el.textContent = CARD_STYLE;
  }, []);

  const cssVars = {
    '--mc-radius':   cfg.radius + 'px',
    '--mc-L':        String(cfg.surfaceL),
    '--mc-C':        String(cfg.surfaceC),
    '--mc-H':        String(cfg.surfaceH),
    '--mc-contrast': String(cfg.contrast),
  } as React.CSSProperties;

  return (
    <div
      className={'mc-stage ' + className}
      style={{ width, height, ...cssVars, ...style }}
      onClick={onClick}
    >
      <div className="mc-card" style={{ width, height, flex: height === '100%' ? 1 : undefined, minHeight: 0 }}>
        <div className="mc-content">{children}</div>
      </div>
    </div>
  );
}

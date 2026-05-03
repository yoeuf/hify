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
  radius: 22,
  surfaceL: 0.18,
  surfaceC: 0.006,
  surfaceH: 255,
  contrast: 0.18,
  edgeSheen: 0.6,
  edgeWidth: 1,
  noiseOpacity: 0.12,
  noiseScale: 1.0,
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
    background:
      linear-gradient(
        145deg,
        oklch(calc(var(--mc-L) + var(--mc-contrast)) var(--mc-C) var(--mc-H)) 0%,
        oklch(var(--mc-L) var(--mc-C) var(--mc-H)) 45%,
        oklch(calc(var(--mc-L) - var(--mc-contrast) * .6) var(--mc-C) var(--mc-H)) 100%
      );
    box-shadow:
      0 1px 0 oklch(calc(var(--mc-L) + .25) var(--mc-C) var(--mc-H) / .35) inset,
      0 0 0 .5px oklch(calc(var(--mc-L) - .08) var(--mc-C) var(--mc-H)) inset,
      0 30px 60px -20px oklch(calc(var(--mc-L) - .15) var(--mc-C) var(--mc-H) / .8),
      0 18px 36px -18px rgba(0,0,0,.55);
    overflow: hidden;
    cursor: pointer;
    transition: transform .25s cubic-bezier(.2,.7,.2,1), box-shadow .25s ease;
    will-change: transform;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .mc-card:hover{
    transform: scale(1.01);
    box-shadow:
      0 1px 0 oklch(calc(var(--mc-L) + .25) var(--mc-C) var(--mc-H) / .35) inset,
      0 0 0 .5px oklch(calc(var(--mc-L) - .08) var(--mc-C) var(--mc-H)) inset,
      0 60px 120px -20px oklch(calc(var(--mc-L) - .15) var(--mc-C) var(--mc-H) / 1.0),
      0 40px 80px -18px rgba(0,0,0,.8);
  }
  .mc-layer{
    position: absolute; inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }
  .mc-edge{
    mix-blend-mode: normal;
    box-shadow:
      inset 0 0 0 var(--mc-edge-w, 1px)
        oklch(.95 .02 var(--mc-H) / calc(var(--mc-edge, .6) * .8)),
      inset 0 1px 0
        oklch(1 0 0 / calc(var(--mc-edge, .6) * .5));
    background: linear-gradient(
      135deg,
      oklch(1 .02 var(--mc-H) / calc(var(--mc-edge, .6) * .25)) 0%,
      transparent 30%,
      transparent 70%,
      oklch(1 .02 var(--mc-H) / calc(var(--mc-edge, .6) * .15)) 100%
    );
  }
  .mc-noise{
    background-image: var(--mc-noise-url);
    background-size: calc(180px * var(--mc-noise-scale, 1));
    opacity: var(--mc-noise-op, .12);
    mix-blend-mode: overlay;
  }
  .mc-content{
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
`;

const NOISE_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'>
  <filter id='n'>
    <feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/>
    <feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 0'/>
  </filter>
  <rect width='100%' height='100%' filter='url(#n)'/>
</svg>`;
const NOISE_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(NOISE_SVG)}")`;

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
    if (document.getElementById('mc-card-style')) return;
    const el = document.createElement('style');
    el.id = 'mc-card-style';
    el.textContent = CARD_STYLE;
    document.head.appendChild(el);
  }, []);

  const cssVars = {
    '--mc-radius':      cfg.radius + 'px',
    '--mc-L':           String(cfg.surfaceL),
    '--mc-C':           String(cfg.surfaceC),
    '--mc-H':           String(cfg.surfaceH),
    '--mc-contrast':    String(cfg.contrast),
    '--mc-edge':        String(cfg.edgeSheen),
    '--mc-edge-w':      cfg.edgeWidth + 'px',
    '--mc-noise-url':   NOISE_URL,
    '--mc-noise-op':    String(cfg.noiseOpacity),
    '--mc-noise-scale': String(cfg.noiseScale),
  } as React.CSSProperties;

  return (
    <div
      className={'mc-stage ' + className}
      style={{ width, height, ...cssVars, ...style }}
      onClick={onClick}
    >
      <div className="mc-card" style={{ width, height, flex: height === '100%' ? 1 : undefined, minHeight: 0 }}>
        <div className="mc-content">{children}</div>
        <div className="mc-layer mc-noise" />
        <div className="mc-layer mc-edge" />
      </div>
    </div>
  );
}

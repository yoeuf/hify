import React, { useEffect } from 'react';
import { CARD_THEMES } from './card';

export const ROW_THEMES = CARD_THEMES;
export type RowThemeName = keyof typeof ROW_THEMES;

export const ROW_DEFAULTS = {
  radius: 14,
  surfaceL: 0.18,
  surfaceC: 0.006,
  surfaceH: 255,
  contrast: 0.14,
  edgeSheen: 0.55,
  edgeWidth: 1,
  noiseOpacity: 0.10,
  noiseScale: 1.0,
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
    background:
      linear-gradient(
        to right,
        oklch(calc(var(--mr-L) + var(--mr-contrast)) var(--mr-C) var(--mr-H)) 0%,
        oklch(var(--mr-L) var(--mr-C) var(--mr-H)) 50%,
        oklch(calc(var(--mr-L) - var(--mr-contrast) * .6) var(--mr-C) var(--mr-H)) 100%
      );
    box-shadow:
      0 1px 0 oklch(calc(var(--mr-L) + .25) var(--mr-C) var(--mr-H) / .35) inset,
      0 0 0 .5px oklch(calc(var(--mr-L) - .08) var(--mr-C) var(--mr-H)) inset,
      0 18px 36px -18px oklch(calc(var(--mr-L) - .15) var(--mr-C) var(--mr-H) / .7),
      0 10px 20px -12px rgba(0,0,0,.5);
    overflow: hidden;
    cursor: pointer;
    transition: transform .25s cubic-bezier(.2,.7,.2,1), box-shadow .25s ease;
    will-change: transform;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .mr-row:hover{
    transform: scale(1.01);
    box-shadow:
      0 1px 0 oklch(calc(var(--mr-L) + .25) var(--mr-C) var(--mr-H) / .35) inset,
      0 0 0 .5px oklch(calc(var(--mr-L) - .08) var(--mr-C) var(--mr-H)) inset,
      0 40px 80px -18px oklch(calc(var(--mr-L) - .15) var(--mr-C) var(--mr-H) / 1.0),
      0 24px 48px -12px rgba(0,0,0,.75);
  }
  .mr-layer{
    position: absolute; inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }
  .mr-edge{
    box-shadow:
      inset 0 0 0 var(--mr-edge-w, 1px)
        oklch(.95 .02 var(--mr-H) / calc(var(--mr-edge, .55) * .8)),
      inset 0 1px 0
        oklch(1 0 0 / calc(var(--mr-edge, .55) * .5));
    background: linear-gradient(
      90deg,
      oklch(1 .02 var(--mr-H) / calc(var(--mr-edge, .55) * .25)) 0%,
      transparent 30%,
      transparent 70%,
      oklch(1 .02 var(--mr-H) / calc(var(--mr-edge, .55) * .15)) 100%
    );
  }
  .mr-noise{
    background-image: var(--mr-noise-url);
    background-size: calc(180px * var(--mr-noise-scale, 1));
    opacity: var(--mr-noise-op, .1);
    mix-blend-mode: overlay;
  }
  .mr-content{
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
`;

const ROW_NOISE_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'>
  <filter id='n'>
    <feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/>
    <feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 0'/>
  </filter>
  <rect width='100%' height='100%' filter='url(#n)'/>
</svg>`;
const ROW_NOISE_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(ROW_NOISE_SVG)}")`;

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
    if (document.getElementById('mr-row-style')) return;
    const el = document.createElement('style');
    el.id = 'mr-row-style';
    el.textContent = ROW_STYLE;
    document.head.appendChild(el);
  }, []);

  const cssVars = {
    '--mr-radius':      cfg.radius + 'px',
    '--mr-L':           String(cfg.surfaceL),
    '--mr-C':           String(cfg.surfaceC),
    '--mr-H':           String(cfg.surfaceH),
    '--mr-contrast':    String(cfg.contrast),
    '--mr-edge':        String(cfg.edgeSheen),
    '--mr-edge-w':      cfg.edgeWidth + 'px',
    '--mr-noise-url':   ROW_NOISE_URL,
    '--mr-noise-op':    String(cfg.noiseOpacity),
    '--mr-noise-scale': String(cfg.noiseScale),
  } as React.CSSProperties;

  return (
    <div
      className={'mr-stage ' + className}
      style={{ width: width ?? '100%', height, ...cssVars, ...style }}
      onClick={onClick}
    >
      <div className="mr-row" style={{ width: '100%', height, flex: 1, minHeight: 0 }}>
        <div className="mr-content">{children}</div>
        <div className="mr-layer mr-noise" />
        <div className="mr-layer mr-edge" />
      </div>
    </div>
  );
}

import React, { useRef, useEffect, useCallback } from 'react';
import { CARD_THEMES } from './card';

export const ROW_THEMES = CARD_THEMES;
export type RowThemeName = keyof typeof ROW_THEMES;

export const ROW_DEFAULTS = {
  perspective: 1200,
  tiltMaxX: 6,
  tiltMaxY: 10,
  lift: 8,
  scale: 1.01,
  radius: 14,
  surfaceL: 0.18,
  surfaceC: 0.006,
  surfaceH: 255,
  contrast: 0.14,
  specularSize: 35,
  specularOpacity: 0.55,
  specularSoftness: 50,
  specularBlur: 0,
  iridescence: 0.6,
  iridHueShift: 0,
  iridSpread: 25,
  iridMode: 'rainbow' as 'rainbow' | 'duotone' | 'oilslick',
  edgeSheen: 0.55,
  edgeWidth: 1,
  noiseOpacity: 0.10,
  noiseScale: 1.0,
  glow: 0.55,
  glowSize: 80,
  glowFollow: 1,
  ease: 0.20,
  resetEase: 0.10,
};

const ROW_STYLE = `
  .mr-stage{
    perspective: var(--mr-persp, 1200px);
    transform-style: preserve-3d;
    display: block;
    isolation: isolate;
    width: 100%;
  }
  .mr-row{
    position: relative;
    transform-style: preserve-3d;
    transform:
      translate3d(0,0, var(--mr-lift, 0px))
      rotateX(var(--mr-rx, 0deg))
      rotateY(var(--mr-ry, 0deg))
      scale(var(--mr-scale, 1));
    transition: transform .18s cubic-bezier(.2,.7,.2,1);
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
    will-change: transform;
    cursor: pointer;
  }
  .mr-layer{
    position: absolute; inset: 0;
    border-radius: inherit;
    pointer-events: none;
    mix-blend-mode: screen;
  }
  .mr-specular{
    background: radial-gradient(
      ellipse calc(var(--mr-spec-size, 35%) * 1.4) var(--mr-spec-size, 35%)
        at var(--mr-mx, 50%) var(--mr-my, 50%),
      oklch(0.98 0.02 var(--mr-H)) 0%,
      oklch(0.85 0.04 var(--mr-H) / .8) calc(var(--mr-spec-soft, 50%) * .3),
      oklch(0.5 0.02 var(--mr-H) / 0) var(--mr-spec-soft, 50%)
    );
    opacity: calc(var(--mr-spec-op, .55) * var(--mr-hover, 0));
    transition: opacity .35s ease;
    filter: blur(var(--mr-spec-blur, 0px));
  }
  .mr-iridescent{
    background:
      radial-gradient(
        ellipse calc(var(--mr-irid-spread, 40%) * 1.5) var(--mr-irid-spread, 40%)
          at var(--mr-mx, 50%) var(--mr-my, 50%),
        transparent 0%,
        var(--mr-irid-c1) 22%,
        var(--mr-irid-c2) 38%,
        var(--mr-irid-c3) 52%,
        var(--mr-irid-c4) 66%,
        transparent 80%
      );
    opacity: calc(var(--mr-irid, 1) * var(--mr-hover, 0) * .35);
    mix-blend-mode: plus-lighter;
    filter: saturate(1.1) hue-rotate(var(--mr-irid-shift, 0deg));
    transition: opacity .35s ease;
  }
  .mr-edge{
    border-radius: inherit;
    box-shadow:
      inset 0 0 0 var(--mr-edge-w, 1px)
        oklch(.95 .02 var(--mr-H) / calc(var(--mr-edge, .55) * .8)),
      inset 0 1px 0
        oklch(1 0 0 / calc(var(--mr-edge, .55) * .5));
    background: linear-gradient(
      calc(var(--mr-ry, 0deg) * 8 + 90deg),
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
  .mr-glow{
    position: absolute;
    inset: -28px;
    border-radius: calc(var(--mr-radius, 14px) + 14px);
    z-index: -1;
    pointer-events: none;
    background: radial-gradient(
      ellipse calc(var(--mr-glow-size, 80px) * 1.6) var(--mr-glow-size, 80px) at
        calc(var(--mr-mx, 50%) * var(--mr-glow-follow, 1) + (1 - var(--mr-glow-follow, 1)) * 50%)
        calc(var(--mr-my, 50%) * var(--mr-glow-follow, 1) + (1 - var(--mr-glow-follow, 1)) * 50%),
      oklch(.85 .12 var(--mr-H) / calc(var(--mr-glow, .55) * .6)) 0%,
      oklch(.7 .15 calc(var(--mr-H) + 60) / calc(var(--mr-glow, .55) * .3)) 35%,
      transparent 75%
    );
    filter: blur(22px);
    opacity: var(--mr-glow-on, 0);
    transition: opacity .35s ease;
  }
  .mr-content{
    position: relative;
    transform: translateZ(20px);
    transform-style: preserve-3d;
    height: 100%;
  }
  .mr-row[data-active="1"]{
    transition: transform .05s linear;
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

function rowIridescentPalette(mode: string, baseH: number): [string, string, string, string] {
  const a = (h: number) => `oklch(.92 .12 ${(baseH + h + 360) % 360} / .55)`;
  switch (mode) {
    case 'duotone':  return [a(40), a(80), a(140), a(200)];
    case 'oilslick': return [a(180), a(260), a(40), a(120)];
    default:         return [a(0), a(80), a(180), a(280)];
  }
}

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

  const stageRef = useRef<HTMLDivElement>(null);
  const rowRef   = useRef<HTMLDivElement>(null);
  const glowRef  = useRef<HTMLDivElement>(null);
  const rafRef   = useRef<number>(0);
  const target   = useRef({ mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 });
  const current  = useRef({ mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 });
  const easeRef  = useRef(cfg.ease);

  useEffect(() => {
    if (document.getElementById('mr-row-style')) return;
    const el = document.createElement('style');
    el.id = 'mr-row-style';
    el.textContent = ROW_STYLE;
    document.head.appendChild(el);
  }, []);

  useEffect(() => {
    const tick = () => {
      const e = easeRef.current;
      const t = target.current;
      const c = current.current;
      c.mx += (t.mx - c.mx) * e;
      c.my += (t.my - c.my) * e;
      c.rx += (t.rx - c.rx) * e;
      c.ry += (t.ry - c.ry) * e;
      c.lift += (t.lift - c.lift) * e;
      c.scale += (t.scale - c.scale) * e;
      const r = rowRef.current;
      if (r) {
        r.style.setProperty('--mr-mx', c.mx.toFixed(2) + '%');
        r.style.setProperty('--mr-my', c.my.toFixed(2) + '%');
        r.style.setProperty('--mr-rx', c.rx.toFixed(2) + 'deg');
        r.style.setProperty('--mr-ry', c.ry.toFixed(2) + 'deg');
        r.style.setProperty('--mr-lift', c.lift.toFixed(2) + 'px');
        r.style.setProperty('--mr-scale', c.scale.toFixed(3));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const onMove = useCallback((e: React.MouseEvent) => {
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    const nx = (px - 50) / 50;
    const ny = (py - 50) / 50;
    target.current.mx = px;
    target.current.my = py;
    target.current.ry =  nx * cfg.tiltMaxY;
    target.current.rx = -ny * cfg.tiltMaxX;
    target.current.lift = cfg.lift;
    target.current.scale = cfg.scale;
    easeRef.current = cfg.ease;
    rowRef.current?.setAttribute('data-active', '1');
  }, [cfg.tiltMaxX, cfg.tiltMaxY, cfg.lift, cfg.scale, cfg.ease]);

  const onEnter = useCallback(() => {
    glowRef.current?.style.setProperty('--mr-glow-on', '1');
    rowRef.current?.style.setProperty('--mr-hover', '1');
  }, []);

  const onLeave = useCallback(() => {
    target.current.mx = 50; target.current.my = 50;
    target.current.rx = 0;  target.current.ry = 0;
    target.current.lift = 0; target.current.scale = 1;
    easeRef.current = cfg.resetEase;
    rowRef.current?.removeAttribute('data-active');
    rowRef.current?.style.setProperty('--mr-hover', '0');
    glowRef.current?.style.setProperty('--mr-glow-on', '0');
  }, [cfg.resetEase]);

  const [c1, c2, c3, c4] = rowIridescentPalette(cfg.iridMode, cfg.surfaceH);

  const cssVars = {
    '--mr-persp':       cfg.perspective + 'px',
    '--mr-radius':      cfg.radius + 'px',
    '--mr-L':           String(cfg.surfaceL),
    '--mr-C':           String(cfg.surfaceC),
    '--mr-H':           String(cfg.surfaceH),
    '--mr-contrast':    String(cfg.contrast),
    '--mr-spec-size':   cfg.specularSize + '%',
    '--mr-spec-op':     String(cfg.specularOpacity),
    '--mr-spec-soft':   cfg.specularSoftness + '%',
    '--mr-spec-blur':   cfg.specularBlur + 'px',
    '--mr-irid':        String(cfg.iridescence),
    '--mr-irid-shift':  cfg.iridHueShift + 'deg',
    '--mr-irid-spread': cfg.iridSpread + '%',
    '--mr-irid-c1': c1, '--mr-irid-c2': c2,
    '--mr-irid-c3': c3, '--mr-irid-c4': c4,
    '--mr-edge':        String(cfg.edgeSheen),
    '--mr-edge-w':      cfg.edgeWidth + 'px',
    '--mr-noise-url':   ROW_NOISE_URL,
    '--mr-noise-op':    String(cfg.noiseOpacity),
    '--mr-noise-scale': String(cfg.noiseScale),
    '--mr-glow':        String(cfg.glow),
    '--mr-glow-size':   cfg.glowSize + 'px',
    '--mr-glow-follow': String(cfg.glowFollow),
  } as React.CSSProperties;

  return (
    <div
      ref={stageRef}
      className={'mr-stage ' + className}
      style={{ width: width ?? '100%', height, ...cssVars, ...style }}
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onClick={onClick}
    >
      <div ref={glowRef} className="mr-glow" />
      <div ref={rowRef} className="mr-row" style={{ width: '100%', height }}>
        <div className="mr-content">{children}</div>
        <div className="mr-layer mr-iridescent" />
        <div className="mr-layer mr-specular" />
        <div className="mr-layer mr-noise" />
        <div className="mr-layer mr-edge" />
      </div>
    </div>
  );
}

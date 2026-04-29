import React, { useRef, useEffect, useCallback } from 'react';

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
  perspective: 900,
  tiltMax: 14,
  lift: 14,
  scale: 1.02,
  radius: 22,
  surfaceL: 0.18,
  surfaceC: 0.006,
  surfaceH: 255,
  contrast: 0.18,
  specularSize: 55,
  specularOpacity: 0.55,
  specularSoftness: 60,
  specularBlur: 0,
  iridescence: 0.6,
  iridHueShift: 0,
  iridSpread: 35,
  iridMode: 'rainbow' as 'rainbow' | 'duotone' | 'oilslick',
  edgeSheen: 0.6,
  edgeWidth: 1,
  noiseOpacity: 0.12,
  noiseScale: 1.0,
  glow: 0.7,
  glowSize: 60,
  glowFollow: 1,
  ease: 0.18,
  resetEase: 0.08,
};

const CARD_STYLE = `
  .mc-stage{
    perspective: var(--mc-persp, 900px);
    transform-style: preserve-3d;
    display: inline-block;
    isolation: isolate;
  }
  .mc-card{
    position: relative;
    transform-style: preserve-3d;
    transform:
      translate3d(0,0, var(--mc-lift, 0px))
      rotateX(var(--mc-rx, 0deg))
      rotateY(var(--mc-ry, 0deg))
      scale(var(--mc-scale, 1));
    transition: transform .18s cubic-bezier(.2,.7,.2,1);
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
    will-change: transform;
    cursor: pointer;
  }
  .mc-layer{
    position: absolute; inset: 0;
    border-radius: inherit;
    pointer-events: none;
    mix-blend-mode: screen;
  }
  .mc-iridescent{
    --p: var(--mc-mx, 50%) var(--mc-my, 50%);
    background:
      radial-gradient(
        circle var(--mc-irid-spread, 60%) at var(--p),
        transparent 0%,
        var(--mc-irid-c1) 22%,
        var(--mc-irid-c2) 38%,
        var(--mc-irid-c3) 52%,
        var(--mc-irid-c4) 66%,
        transparent 80%
      );
    opacity: calc(var(--mc-irid, 1) * var(--mc-hover, 0) * .35);
    mix-blend-mode: plus-lighter;
    filter: saturate(1.1) hue-rotate(var(--mc-irid-shift, 0deg));
    transition: opacity .35s ease;
  }
  .mc-specular{
    background: radial-gradient(
      circle var(--mc-spec-size, 55%) at var(--mc-mx, 50%) var(--mc-my, 50%),
      oklch(0.98 0.02 var(--mc-H)) 0%,
      oklch(0.85 0.04 var(--mc-H) / .8) calc(var(--mc-spec-soft, 60%) * .3),
      oklch(0.5 0.02 var(--mc-H) / 0) var(--mc-spec-soft, 60%)
    );
    opacity: calc(var(--mc-spec-op, .55) * var(--mc-hover, 0));
    filter: blur(var(--mc-spec-blur, 0px));
    transition: opacity .35s ease;
  }
  .mc-edge{
    border-radius: inherit;
    box-shadow:
      inset 0 0 0 var(--mc-edge-w, 1px)
        oklch(.95 .02 var(--mc-H) / calc(var(--mc-edge, .6) * .8)),
      inset 0 1px 0
        oklch(1 0 0 / calc(var(--mc-edge, .6) * .5));
    mix-blend-mode: normal;
    background: linear-gradient(
      calc(var(--mc-ry, 0deg) * 6 + 135deg),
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
  .mc-glow{
    position: absolute;
    inset: -40px;
    border-radius: calc(var(--mc-radius, 22px) + 20px);
    z-index: -1;
    pointer-events: none;
    background: radial-gradient(
      circle var(--mc-glow-size, 60px) at
        calc(var(--mc-mx, 50%) * var(--mc-glow-follow, 1) + (1 - var(--mc-glow-follow, 1)) * 50%)
        calc(var(--mc-my, 50%) * var(--mc-glow-follow, 1) + (1 - var(--mc-glow-follow, 1)) * 50%),
      oklch(.85 .12 var(--mc-H) / calc(var(--mc-glow, .7) * .65)) 0%,
      oklch(.7 .15 calc(var(--mc-H) + 60) / calc(var(--mc-glow, .7) * .35)) 35%,
      transparent 75%
    );
    filter: blur(28px);
    opacity: var(--mc-glow-on, 0);
    transition: opacity .35s ease;
  }
  .mc-content{
    position: relative;
    transform: translateZ(30px);
    transform-style: preserve-3d;
    height: 100%;
  }
  .mc-card[data-active="1"]{
    transition: transform .05s linear;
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

function iridescentPalette(mode: string, baseH: number): [string, string, string, string] {
  const a = (h: number) => `oklch(.92 .12 ${(baseH + h + 360) % 360} / .55)`;
  switch (mode) {
    case 'duotone':  return [a(40), a(80), a(140), a(200)];
    case 'oilslick': return [a(180), a(260), a(40), a(120)];
    default:         return [a(0), a(80), a(180), a(280)];
  }
}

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

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef  = useRef<HTMLDivElement>(null);
  const glowRef  = useRef<HTMLDivElement>(null);
  const rafRef   = useRef<number>(0);
  const target   = useRef({ mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 });
  const current  = useRef({ mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 });
  const easeRef  = useRef(cfg.ease);

  useEffect(() => {
    if (document.getElementById('mc-card-style')) return;
    const el = document.createElement('style');
    el.id = 'mc-card-style';
    el.textContent = CARD_STYLE;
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
      const card = cardRef.current;
      if (card) {
        card.style.setProperty('--mc-mx', c.mx.toFixed(2) + '%');
        card.style.setProperty('--mc-my', c.my.toFixed(2) + '%');
        card.style.setProperty('--mc-rx', c.rx.toFixed(2) + 'deg');
        card.style.setProperty('--mc-ry', c.ry.toFixed(2) + 'deg');
        card.style.setProperty('--mc-lift', c.lift.toFixed(2) + 'px');
        card.style.setProperty('--mc-scale', c.scale.toFixed(3));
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
    target.current.ry = nx * cfg.tiltMax;
    target.current.rx = -ny * cfg.tiltMax;
    target.current.lift = cfg.lift;
    target.current.scale = cfg.scale;
    easeRef.current = cfg.ease;
    cardRef.current?.setAttribute('data-active', '1');
  }, [cfg.tiltMax, cfg.lift, cfg.scale, cfg.ease]);

  const onEnter = useCallback(() => {
    glowRef.current?.style.setProperty('--mc-glow-on', '1');
    cardRef.current?.style.setProperty('--mc-hover', '1');
  }, []);

  const onLeave = useCallback(() => {
    target.current.mx = 50; target.current.my = 50;
    target.current.rx = 0;  target.current.ry = 0;
    target.current.lift = 0; target.current.scale = 1;
    easeRef.current = cfg.resetEase;
    cardRef.current?.removeAttribute('data-active');
    cardRef.current?.style.setProperty('--mc-hover', '0');
    glowRef.current?.style.setProperty('--mc-glow-on', '0');
  }, [cfg.resetEase]);

  const [c1, c2, c3, c4] = iridescentPalette(cfg.iridMode, cfg.surfaceH);

  const cssVars = {
    '--mc-persp':       cfg.perspective + 'px',
    '--mc-radius':      cfg.radius + 'px',
    '--mc-L':           String(cfg.surfaceL),
    '--mc-C':           String(cfg.surfaceC),
    '--mc-H':           String(cfg.surfaceH),
    '--mc-contrast':    String(cfg.contrast),
    '--mc-spec-size':   cfg.specularSize + '%',
    '--mc-spec-op':     String(cfg.specularOpacity),
    '--mc-spec-soft':   cfg.specularSoftness + '%',
    '--mc-spec-blur':   cfg.specularBlur + 'px',
    '--mc-irid':        String(cfg.iridescence),
    '--mc-irid-shift':  cfg.iridHueShift + 'deg',
    '--mc-irid-spread': cfg.iridSpread + '%',
    '--mc-irid-c1': c1, '--mc-irid-c2': c2,
    '--mc-irid-c3': c3, '--mc-irid-c4': c4,
    '--mc-edge':        String(cfg.edgeSheen),
    '--mc-edge-w':      cfg.edgeWidth + 'px',
    '--mc-noise-url':   NOISE_URL,
    '--mc-noise-op':    String(cfg.noiseOpacity),
    '--mc-noise-scale': String(cfg.noiseScale),
    '--mc-glow':        String(cfg.glow),
    '--mc-glow-size':   cfg.glowSize + 'px',
    '--mc-glow-follow': String(cfg.glowFollow),
  } as React.CSSProperties;

  return (
    <div
      ref={stageRef}
      className={'mc-stage ' + className}
      style={{ width, height, ...cssVars, ...style }}
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onClick={onClick}
    >
      <div ref={glowRef} className="mc-glow" />
      <div ref={cardRef} className="mc-card" style={{ width, height }}>
        <div className="mc-content">{children}</div>
        <div className="mc-layer mc-iridescent" />
        <div className="mc-layer mc-specular" />
        <div className="mc-layer mc-noise" />
        <div className="mc-layer mc-edge" />
      </div>
    </div>
  );
}

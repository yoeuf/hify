import React, { useState, useLayoutEffect, useRef } from "react";
import { T, mono, sans, serif } from "../lib/tokens";

// ── Depth System ─────────────────────────────────────────────────────────────
type DepthKind = 'solid' | 'ghost' | 'tinted' | 'dark';

const depthFor = (kind: DepthKind, color: string) => {
  switch (kind) {
    case 'solid':
      return {
        shadow: `0 1px 2px ${color}66, 0 4px 8px -2px ${color}55, 0 14px 28px -8px ${color}77, 0 22px 44px -14px ${color}88`,
        shadowHover: `0 2px 4px ${color}88, 0 8px 16px -4px ${color}77, 0 22px 40px -10px ${color}99, 0 32px 60px -18px ${color}aa`,
        inset: `inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0,0,0,.14)`,
      };
    case 'ghost':
      return {
        shadow: `0 1px 2px rgba(26,21,18,.08), 0 4px 10px -2px rgba(26,21,18,.1), 0 12px 28px -8px rgba(26,21,18,.14)`,
        shadowHover: `0 2px 4px rgba(26,21,18,.12), 0 8px 18px -4px rgba(26,21,18,.16), 0 22px 44px -12px rgba(26,21,18,.22)`,
        inset: 'inset 0 1px 0 rgba(255,255,255,.6)',
      };
    case 'tinted':
      return {
        shadow: `0 1px 2px ${color}33, 0 4px 10px -2px ${color}33, 0 14px 28px -8px ${color}44, 0 22px 44px -14px ${color}55`,
        shadowHover: `0 2px 4px ${color}44, 0 8px 18px -4px ${color}55, 0 24px 44px -12px ${color}66, 0 32px 64px -18px ${color}77`,
        inset: `inset 0 1px 0 rgba(255,255,255,.85), inset 0 -1px 0 ${color}22`,
      };
    case 'dark':
      return {
        shadow: `0 1px 2px rgba(0,0,0,.3), 0 10px 24px -10px rgba(0,0,0,.45)`,
        shadowHover: `0 2px 4px rgba(0,0,0,.35), 0 18px 36px -12px rgba(0,0,0,.55)`,
        inset: `inset 0 1px 0 rgba(255,255,255,.08)`,
      };
    default:
      return { shadow: 'none', shadowHover: 'none', inset: 'none' };
  }
};

interface ShellProps {
  h?: number;
  padX?: number;
  radius?: number;
  bg: string;
  fg: string;
  border?: string;
  borderW?: number;
  font?: number;
  depth: any;
}

const shellStyle = ({ h = 48, padX = 24, radius = 10, bg, fg, border = 'transparent', borderW = 0, font = 15, depth }: ShellProps): React.CSSProperties => ({
  position: 'relative',
  display: 'inline-flex', 
  alignItems: 'center', 
  justifyContent: 'center', 
  gap: 10,
  height: h, 
  padding: `0 ${padX}px`,
  border: `${borderW}px solid ${border}`,
  borderRadius: radius,
  background: bg, 
  color: fg,
  font: `600 ${font}px/1 Inter, ui-sans-serif, system-ui, sans-serif`,
  letterSpacing: '.01em',
  cursor: 'pointer', 
  outline: 'none',
  overflow: 'hidden', 
  isolation: 'isolate',
  boxShadow: `${depth.shadow}, ${depth.inset}`,
  transition: 'box-shadow .25s cubic-bezier(.2,.8,.2,1), transform .25s cubic-bezier(.2,.8,.2,1), background .2s, color .2s, border-color .2s',
  //@ts-ignore
  '--sh-hover': `${depth.shadowHover}, ${depth.inset}`,
});

// ── Components ─────────────────────────────────────────────────────────────

interface BaseProps {
  label?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

// 01 — Plane flyby (Standard)
export const PlaneFlybyButton: React.FC<BaseProps & { primary?: string; paper?: string }> = ({ 
  primary = T.primary, 
  paper = "#fff", 
  label = 'Submit',
  ...props 
}) => {
  const depth = depthFor('solid', primary);
  const [key, setKey] = useState(0);
  const h = 48;
  const vbW = 220, padR = 28, padBot = 18, padTop = 4;
  const vbH = h + padTop + padBot;
  const trailY = padTop + h + padBot * 0.6;
  const endX = vbW - 6, endY = padTop + h * 0.82;
  const pathD = `M 2 ${trailY} L ${vbW * 0.72} ${trailY} C ${vbW * 0.88} ${trailY}, ${vbW * 0.98} ${padTop + h + padBot * 0.2}, ${endX} ${endY}`;
  
  return (
    <button 
      className={`btn-01 ${props.className || ''}`}
      onMouseEnter={() => setKey(k => k + 1)}
      onClick={props.onClick}
      type={props.type}
      disabled={props.disabled}
      style={{ ...shellStyle({ h, bg: primary, fg: paper, depth }), ...props.style }}
    >
      <span style={{ position: 'relative', zIndex: 2 }}>{label}</span>
      <span key={key} aria-hidden="true" className="fx-planefly"
        style={{ position: 'absolute', left: -8, right: -padR, top: -padTop, bottom: -padBot, pointerEvents: 'none' }}>
        <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
          <path d={pathD} fill="none" stroke={paper} strokeWidth="2.5" strokeLinecap="round" pathLength="100" className="fx-trail" />
        </svg>
        <PlaneOnPath d={pathD} vbW={vbW} vbH={vbH} size={18} color={paper} />
      </span>
    </button>
  );
};

// 01b — Advanced Plane Button (Ported from plane-button.jsx)
export interface PlaneButtonProps extends BaseProps {
  variant?: 'solid' | 'ghost' | 'ticket' | 'split';
  size?: 'sm' | 'md' | 'lg';
  primary?: string;
  accent?: string;
  ink?: string;
  paper?: string;
  speed?: number;
  destination?: string;
}

const sizeMap = {
  sm: { h: 38, padX: 22, font: 13, plane: 16, trail: 2,   tag: 10 },
  md: { h: 52, padX: 30, font: 15, plane: 20, trail: 2.5, tag: 11 },
  lg: { h: 68, padX: 40, font: 18, plane: 26, trail: 3,   tag: 12 },
};

const TicketTicks = ({ side = 'left', color }: { side?: 'left' | 'right', color: string }) => (
  <div aria-hidden="true" style={{
    position:'absolute', top:6, bottom:6, [side]:10, width:1,
    display:'flex', flexDirection:'column', justifyContent:'space-between',
    pointerEvents:'none', opacity:.55,
  }}>
    {[0,1,2,3,4,5].map(i => (
      <span key={i} style={{display:'block', width:1, height:4, background:color}} />
    ))}
  </div>
);

export const PlaneButton: React.FC<PlaneButtonProps> = ({
  label = 'Click me',
  variant = 'solid',
  size = 'md',
  primary = T.primary,
  accent = '#F2A93B',
  ink = T.ink,
  paper = '#FFFFFF',
  speed = 1100,
  destination = 'ALG → CDG',
  ...props
}) => {
  const sz = sizeMap[size] || sizeMap.md;
  const [flightKey, setFlightKey] = useState(0);
  const [flying, setFlying] = useState(false);

  const startFlight = () => {
    setFlightKey(k => k + 1);
    setFlying(true);
  };

  const theme = React.useMemo(() => {
    switch (variant) {
      case 'ghost': return { bg:'transparent', border:ink, borderW:1.25, fg:ink, pColor:accent, tColor:accent };
      case 'ticket': return { bg:paper, border:'rgba(26,21,18,.14)', borderW:.75, fg:ink, pColor:accent, tColor:accent };
      case 'split': return { bg:ink, border:ink, borderW:0, fg:paper, pColor:accent, tColor:accent };
      default: return { bg:primary, border:primary, borderW:0, fg:paper, pColor:accent, tColor:accent };
    }
  }, [variant, primary, accent, ink, paper]);

  const depth = React.useMemo(() => {
    const primShadow = `${primary}55`;
    if (variant === 'ghost') return depthFor('ghost', ink);
    if (variant === 'ticket') return depthFor('tinted', primary);
    if (variant === 'split') return depthFor('dark', '#000');
    return depthFor('solid', primary);
  }, [variant, primary, ink]);

  const padL = 4, padR = Math.round(sz.h * 0.45), padTop = Math.round(sz.h * 0.03), padBot = Math.round(sz.h * 0.55);
  const vbW = 1000, vbH = sz.h + padTop + padBot;
  const trailY = padTop + sz.h + padBot * 0.7;
  const pathD = `M ${padL} ${trailY} L ${vbW * 0.76} ${trailY} C ${vbW * 0.9} ${trailY}, ${vbW * 0.99} ${padTop + sz.h + padBot * 0.15}, ${vbW - padR + padR * 0.45} ${padTop + sz.h * 0.82}`;

  return (
    <button
      type={props.type || "button"}
      onClick={props.onClick}
      onMouseEnter={startFlight}
      onMouseLeave={() => setFlying(false)}
      style={{
        ...shellStyle({ h: sz.h, padX: 0, bg: theme.bg, fg: theme.fg, border: theme.border, borderW: theme.borderW, font: sz.font, depth, radius: variant === 'ticket' ? 999 : 10 }),
        padding: 0,
        overflow: 'visible',
        ...props.style
      }}
    >
      {variant === 'ticket' && <TicketTicks side="left" color={ink} />}
      {variant === 'ticket' && <TicketTicks side="right" color={ink} />}

      <span key={flightKey} aria-hidden="true" className={flying ? 'pb-fly-on' : ''} style={{
        position:'absolute', left: -padL, right: -padR, top: -padTop, bottom: -padBot, pointerEvents:'none', zIndex: 0,
        //@ts-ignore
        '--speed': `${speed}ms`
      }}>
        <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="none" style={{ overflow:'visible' }}>
          <path d={pathD} fill="none" stroke={theme.tColor} strokeWidth={sz.trail} strokeLinecap="round" pathLength="100" className="pb-trail-path" />
        </svg>
        <PlaneOnPath d={pathD} vbW={vbW} vbH={vbH} size={sz.plane} color={theme.pColor} />
      </span>

      {variant === 'split' ? (
        <>
          <span style={{ position: 'relative', zIndex: 2, padding: `0 ${sz.padX * 0.7}px 0 ${sz.padX}px` }}>{label}</span>
          <span style={{ 
            position: 'relative', zIndex: 2, padding: `0 ${sz.padX}px`, borderLeft: `1px dashed ${paper}44`,
            fontFamily: mono, fontSize: sz.tag, letterSpacing: '.08em', textTransform: 'uppercase', color: accent
          }}>{destination}</span>
        </>
      ) : (
        <span style={{ position: 'relative', zIndex: 2, padding: `0 ${sz.padX}px` }}>{label}</span>
      )}
    </button>
  );
};

// 02 — Arrow slides right
export const ArrowSlideButton: React.FC<BaseProps & { ink?: string }> = ({ 
  ink = T.ink, 
  label = 'Get started',
  ...props 
}) => {
  const depth = depthFor('ghost', ink);
  return (
    <button 
      className={`btn-02 ${props.className || ''}`}
      style={{ ...shellStyle({ h: 48, bg: 'transparent', fg: ink, border: ink, borderW: 1.25, depth }), ...props.style }}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <span>{label}</span>
      <span className="btn-02-arrow" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', position: 'relative', width: 22, height: 14 }}>
        <span className="btn-02-line" style={{ position: 'absolute', left: 0, top: 6, height: 1.5, background: 'currentColor', borderRadius: 1 }} />
        <svg width="12" height="12" viewBox="0 0 12 12" style={{ position: 'absolute', right: 0, top: 1 }}>
          <path d="M2 6 L10 6 M6 2 L10 6 L6 10" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  );
};

// 06 — Back arrow slides left
export const BackSlideButton: React.FC<BaseProps & { ink?: string }> = ({ 
  ink = T.ink, 
  label = 'Back',
  ...props 
}) => {
  const depth = depthFor('ghost', ink);
  return (
    <button 
      className={`btn-06 ${props.className || ''}`}
      style={{ ...shellStyle({ h: 44, padX: 18, bg: 'transparent', fg: ink, border: 'rgba(26,21,18,.15)', borderW: 1, depth }), ...props.style }}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <span className="btn-06-arrow" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', position: 'relative', width: 20, height: 12 }}>
        <span className="btn-06-line" style={{ position: 'absolute', right: 0, top: 5, height: 1.5, background: 'currentColor', borderRadius: 1 }} />
        <svg width="12" height="12" viewBox="0 0 12 12" style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d="M10 6 L2 6 M6 2 L2 6 L6 10" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
};

// 07 — Import button
export const ImportButton: React.FC<BaseProps & { primary?: string }> = ({ 
  primary = T.primary, 
  label = 'Import',
  ...props 
}) => {
  const tint = `${primary}1f`;
  const depth = depthFor('tinted', primary);
  return (
    <button 
      className={`btn-07 ${props.className || ''}`}
      style={{ ...shellStyle({ h: 46, bg: tint, fg: primary, depth }), ...props.style }}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <span className="btn-07-box" aria-hidden="true" style={{ position: 'relative', display: 'inline-flex', width: 16, height: 16, overflow: 'hidden' }}>
        <svg width="16" height="16" viewBox="0 0 16 16" className="btn-07-arrow" style={{ position: 'absolute', inset: 0 }}>
          <path d="M8 2 L8 11 M4 7 L8 11 L12 7" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg width="16" height="16" viewBox="0 0 16 16" style={{ position: 'absolute', inset: 0 }}>
          <path d="M2 12 L2 14 L14 14 L14 12" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
};

// 08 — Export button
export const ExportButton: React.FC<BaseProps & { primary?: string }> = ({ 
  primary = T.primary, 
  label = 'Export',
  ...props 
}) => {
  const tint = `${primary}1f`;
  const depth = depthFor('tinted', primary);
  return (
    <button 
      className={`btn-08 ${props.className || ''}`}
      style={{ ...shellStyle({ h: 46, bg: tint, fg: primary, depth }), ...props.style }}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <span className="btn-08-box" aria-hidden="true" style={{ position: 'relative', display: 'inline-flex', width: 16, height: 16 }}>
        <svg width="16" height="16" viewBox="0 0 16 16" style={{ position: 'absolute', inset: 0 }}>
          <path d="M2 9 L2 14 L14 14 L14 9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
        <svg width="16" height="16" viewBox="0 0 16 16" className="btn-08-arrow" style={{ position: 'absolute', inset: 0 }}>
          <path d="M8 11 L8 2 M4 6 L8 2 L12 6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
};

// 09 — Loading button
export const LoadingButton: React.FC<BaseProps & { primary?: string; paper?: string }> = ({ 
  primary = T.primary, 
  paper = "#fff", 
  label = 'Save',
  ...props 
}) => {
  const depth = depthFor('solid', primary);
  return (
    <button 
      className={`btn-09 ${props.className || ''}`}
      style={{ ...shellStyle({ h: 48, bg: primary, fg: paper, depth }), ...props.style }}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <span className="btn-09-label">{label}</span>
      <span className="btn-09-spinner" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 18 18">
          <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeOpacity=".3" strokeWidth="2" fill="none" />
          <path d="M9 2.5 A6.5 6.5 0 0 1 15.5 9" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </span>
    </button>
  );
};

// 10 — Plus rotate icon button
export const PlusRotateButton: React.FC<{ primary?: string; paper?: string; onClick?: () => void; size?: number; style?: React.CSSProperties }> = ({ 
  primary = T.primary, 
  paper = "#fff", 
  onClick,
  size = 48,
  style
}) => {
  const depth = depthFor('solid', primary);
  return (
    <button 
      className="btn-10" 
      aria-label="Add"
      onClick={onClick}
      style={{ ...shellStyle({ h: size, padX: 0, radius: 999, bg: primary, fg: paper, depth }), width: size, ...style }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" className="btn-10-icon" aria-hidden="true">
        <path d="M10 4 L10 16 M4 10 L16 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
};

// ── Private Helpers ─────────────────────────────────────────────────────────

const PlaneOnPath: React.FC<{ d: string; vbW: number; vbH: number; size: number; color: string }> = ({ d, vbW, vbH, size = 18, color }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [offsetPath, setOffsetPath] = useState<string | null>(null);
  
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width / vbW, sy = r.height / vbH;
      const scaled = d.replace(/([MLCmlc])\s*([^MLCmlc]*)/g, (_, cmd, nums) => {
        const p = nums.trim().split(/[\s,]+/).filter(Boolean).map(Number);
        const out = []; for (let i = 0; i < p.length; i += 2) { out.push((p[i] * sx).toFixed(2)); out.push((p[i + 1] * sy).toFixed(2)); }
        return cmd + ' ' + out.join(' ');
      });
      setOffsetPath(`path("${scaled}")`);
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [d, vbW, vbH]);

  return (
    <span ref={ref} style={{ position: 'absolute', inset: 0 }}>
      {offsetPath && (
        <span className="fx-plane" style={{
          position: 'absolute', left: 0, top: 0, width: size, height: size,
          marginLeft: -size * 0.17, marginTop: -size / 2, color,
          //@ts-ignore
          offsetPath, WebkitOffsetPath: offsetPath,
          offsetRotate: 'auto',
          filter: `drop-shadow(0 0 3px ${color}66)`,
        }}>
          <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: 'block' }}>
            <path fill={color} d="M60 32 C 60 30, 58 29, 54 28.8 L 42 28.2 L 30 6 L 25 6 L 31 28.8 L 20 29.2 L 14 22 L 11 22 L 14 30.8 L 11 31.6 L 11 32.4 L 14 33.2 L 11 42 L 14 42 L 20 34.8 L 31 35.2 L 25 58 L 30 58 L 42 35.8 L 54 35.2 C 58 35, 60 34, 60 32 Z" />
          </svg>
        </span>
      )}
    </span>
  );
};

// ── Global Styles ───────────────────────────────────────────────────────────

const __BC_STYLE = `
button[class^="btn-"]:not(:disabled):hover{
  transform: translateY(-2px);
  box-shadow: var(--sh-hover) !important;
}
button[class^="btn-"]:not(:disabled):active{
  transform: translateY(1px);
  transition-duration:.08s;
}

.btn-01 .fx-trail{ stroke-dasharray: 100 100; stroke-dashoffset: 100; opacity:0; }
.btn-01 .fx-plane{ opacity:0; }
.btn-01:hover .fx-planefly .fx-trail{ animation: pf-trail 1000ms cubic-bezier(.55,.05,.3,1) forwards; }
.btn-01:hover .fx-planefly .fx-plane{ animation: pf-plane 1000ms cubic-bezier(.55,.05,.3,1) forwards; }
@keyframes pf-trail{ 0%{opacity:1; stroke-dashoffset:100;} 100%{opacity:1; stroke-dashoffset:0;} }
@keyframes pf-plane{ 0%{opacity:1; offset-distance:0%;} 100%{opacity:1; offset-distance:100%;} }

.btn-02 .btn-02-arrow{ transition: transform .35s cubic-bezier(.55,.05,.3,1); }
.btn-02 .btn-02-line{ width:0; right:12px; transition: width .35s cubic-bezier(.55,.05,.3,1); }
.btn-02:hover .btn-02-arrow{ transform: translateX(4px); }
.btn-02:hover .btn-02-line{ width:14px; }

.btn-06 .btn-06-arrow{ transition: transform .35s cubic-bezier(.55,.05,.3,1); }
.btn-06 .btn-06-line{ width:0; left:12px; transition: width .35s cubic-bezier(.55,.05,.3,1); }
.btn-06:hover .btn-06-arrow{ transform: translateX(-4px); }
.btn-06:hover .btn-06-line{ width:12px; }

.btn-07-arrow{ transition: transform .4s cubic-bezier(.55,.05,.3,1), opacity .3s; }
.btn-07:hover .btn-07-arrow{ animation: imp-drop .5s cubic-bezier(.55,.05,.3,1); }
@keyframes imp-drop{
  0%{ transform: translateY(-12px); opacity:0; }
  40%{ opacity:1; }
  100%{ transform: translateY(0); opacity:1; }
}

.btn-08 .btn-08-box{ overflow:hidden; }
.btn-08-arrow{ transition: transform .4s cubic-bezier(.55,.05,.3,1), opacity .3s; }
.btn-08:hover .btn-08-arrow{ animation: exp-lift .55s cubic-bezier(.55,.05,.3,1); }
@keyframes exp-lift{
  0%{   transform: translateY(0);    opacity:1; }
  50%{  transform: translateY(-14px); opacity:0; }
  51%{  transform: translateY(14px);  opacity:0; }
  100%{ transform: translateY(0);    opacity:1; }
}

.btn-09-label{ transition: opacity .2s, transform .3s cubic-bezier(.55,.05,.3,1); }
.btn-09-spinner{ position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
  opacity:0; transform: scale(.6); transition: opacity .2s, transform .3s cubic-bezier(.55,.05,.3,1); }
.btn-09-spinner svg{ animation: sp-rot 900ms linear infinite; animation-play-state: paused; }
.btn-09:hover .btn-09-label{ opacity:0; transform: scale(.9); }
.btn-09:hover .btn-09-spinner{ opacity:1; transform: scale(1); }
.btn-09:hover .btn-09-spinner svg{ animation-play-state: running; }
@keyframes sp-rot{ to{ transform: rotate(360deg); } }

.btn-10-icon{ transition: transform .35s cubic-bezier(.55,.05,.3,1); }
.btn-10:hover .btn-10-icon{ transform: rotate(135deg); }

.pb-trail-path{ stroke-dasharray: 100 100; stroke-dashoffset: 100; opacity: 0; }
.fx-plane{ opacity: 0; }
.pb-fly-on .pb-trail-path{ animation: pb-trail-draw var(--speed, 1100ms) cubic-bezier(.55,.05,.3,1) forwards; }
.pb-fly-on .fx-plane{ animation: pb-plane-ride var(--speed, 1100ms) cubic-bezier(.55,.05,.3,1) forwards; }

@keyframes pb-trail-draw{ 0%{ opacity: 1; stroke-dashoffset: 100; } 100%{ opacity: 1; stroke-dashoffset: 0; } }
@keyframes pb-plane-ride{ 0%{ opacity: 1; offset-distance: 0%; } 100%{ opacity: 1; offset-distance: 100%; } }
`;

if (typeof document !== 'undefined' && !document.getElementById('bc-style')) {
  const s = document.createElement('style');
  s.id = 'bc-style'; s.textContent = __BC_STYLE;
  document.head.appendChild(s);
}

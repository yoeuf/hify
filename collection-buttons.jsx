// collection-buttons.jsx — 12 button variants with signature micro-motions.
// Shared depth system (shadow + inset highlight + hover lift).
// One signature motion per button, all on hover, all ~900ms same easing.

// ── Depth util ─────────────────────────────────────────────────────────────
const depthFor = (kind, color) => {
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
      return { shadow:'none', shadowHover:'none', inset:'none' };
  }
};

// Shared button shell props
const shellStyle = ({ h=48, padX=24, radius=10, bg, fg, border='transparent', borderW=0, font=15, depth }) => ({
  position:'relative',
  display:'inline-flex', alignItems:'center', justifyContent:'center', gap:10,
  height:h, padding:`0 ${padX}px`,
  border:`${borderW}px solid ${border}`,
  borderRadius:radius,
  background:bg, color:fg,
  font:`600 ${font}px/1 Inter, ui-sans-serif, system-ui, sans-serif`,
  letterSpacing:'.01em',
  cursor:'pointer', outline:'none',
  overflow:'hidden', isolation:'isolate',
  boxShadow: `${depth.shadow}, ${depth.inset}`,
  transition:'box-shadow .25s cubic-bezier(.2,.8,.2,1), transform .25s cubic-bezier(.2,.8,.2,1), background .2s, color .2s, border-color .2s',
  '--sh-hover': `${depth.shadowHover}, ${depth.inset}`,
});

// ═══════════════════════════════════════════════════════════════════════════
// 01 — Plane flyby (solid primary)
// ═══════════════════════════════════════════════════════════════════════════
function PlaneFlybyButton({ primary, ink, paper, label='Submit' }) {
  const depth = depthFor('solid', primary);
  const [key, setKey] = React.useState(0);
  const h = 48;
  // Path in px — fixed width overlay
  const vbW = 220, padR = 28, padBot = 18, padTop = 4;
  const vbH = h + padTop + padBot;
  const trailY = padTop + h + padBot * 0.6;
  const endX = vbW - 6, endY = padTop + h * 0.82;
  const pathD = `M 2 ${trailY} L ${vbW*0.72} ${trailY} C ${vbW*0.88} ${trailY}, ${vbW*0.98} ${padTop+h+padBot*0.2}, ${endX} ${endY}`;
  return (
    <button className="btn-01"
      onMouseEnter={()=>setKey(k=>k+1)}
      style={shellStyle({h, bg:primary, fg:paper, depth})}>
      <span style={{position:'relative', zIndex:2}}>{label}</span>
      <span key={key} aria-hidden="true" className="fx-planefly"
        style={{position:'absolute', left:-8, right:-padR, top:-padTop, bottom:-padBot, pointerEvents:'none'}}>
        <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="none" style={{overflow:'visible'}}>
          <path d={pathD} fill="none" stroke={paper} strokeWidth="2.5" strokeLinecap="round" pathLength="100" className="fx-trail" />
        </svg>
        <PlaneOnPath d={pathD} vbW={vbW} vbH={vbH} size={18} color={paper} />
      </span>
    </button>
  );
}

// Plane rider (reused)
function PlaneOnPath({ d, vbW, vbH, size=18, color }) {
  const ref = React.useRef(null);
  const [offsetPath, setOffsetPath] = React.useState(null);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width/vbW, sy = r.height/vbH;
      const scaled = d.replace(/([MLCmlc])\s*([^MLCmlc]*)/g, (_, cmd, nums) => {
        const p = nums.trim().split(/[\s,]+/).filter(Boolean).map(Number);
        const out=[]; for (let i=0;i<p.length;i+=2){ out.push((p[i]*sx).toFixed(2)); out.push((p[i+1]*sy).toFixed(2)); }
        return cmd+' '+out.join(' ');
      });
      setOffsetPath(`path("${scaled}")`);
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [d, vbW, vbH]);
  return (
    <span ref={ref} style={{position:'absolute', inset:0}}>
      {offsetPath && (
        <span className="fx-plane" style={{
          position:'absolute', left:0, top:0, width:size, height:size,
          marginLeft:-size*0.17, marginTop:-size/2, color,
          offsetPath, WebkitOffsetPath: offsetPath,
          offsetRotate:'auto', offsetDistance:'0%',
          filter:`drop-shadow(0 0 3px ${color}66)`,
        }}>
          <svg viewBox="0 0 64 64" width={size} height={size} style={{display:'block'}}>
            <path fill={color} d="M60 32 C 60 30, 58 29, 54 28.8 L 42 28.2 L 30 6 L 25 6 L 31 28.8 L 20 29.2 L 14 22 L 11 22 L 14 30.8 L 11 31.6 L 11 32.4 L 14 33.2 L 11 42 L 14 42 L 20 34.8 L 31 35.2 L 25 58 L 30 58 L 42 35.8 L 54 35.2 C 58 35, 60 34, 60 32 Z"/>
          </svg>
        </span>
      )}
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 02 — Arrow slides right with trailing line (ghost)
// ═══════════════════════════════════════════════════════════════════════════
function ArrowSlideButton({ primary, ink, paper, label='Get started' }) {
  const depth = depthFor('ghost', ink);
  return (
    <button className="btn-02"
      style={shellStyle({h:48, bg:'transparent', fg:ink, border:ink, borderW:1.25, depth})}>
      <span>{label}</span>
      <span className="btn-02-arrow" aria-hidden="true" style={{display:'inline-flex', alignItems:'center', position:'relative', width:22, height:14}}>
        <span className="btn-02-line" style={{position:'absolute', left:0, top:6, height:1.5, background:'currentColor', borderRadius:1}} />
        <svg width="12" height="12" viewBox="0 0 12 12" style={{position:'absolute', right:0, top:1}}>
          <path d="M2 6 L10 6 M6 2 L10 6 L6 10" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 03 — Chevron steps forward (pill)
// ═══════════════════════════════════════════════════════════════════════════
function ChevronStepButton({ primary, paper, ink, label='Continue' }) {
  const depth = depthFor('solid', primary);
  return (
    <button className="btn-03"
      style={shellStyle({h:46, padX:22, radius:999, bg:primary, fg:paper, depth})}>
      <span>{label}</span>
      <span className="btn-03-chev" aria-hidden="true" style={{position:'relative', display:'inline-flex', width:18, height:14, overflow:'hidden'}}>
        <Chev className="chev-a" />
        <Chev className="chev-b" />
      </span>
    </button>
  );
}
const Chev = ({ className }) => (
  <svg className={className} width="10" height="12" viewBox="0 0 10 12" style={{position:'absolute', top:0, left:0}}>
    <path d="M2 2 L7 6 L2 10" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// ═══════════════════════════════════════════════════════════════════════════
// 04 — Check draws in (success)
// ═══════════════════════════════════════════════════════════════════════════
function CheckDrawButton({ ink, paper, label='Confirm' }) {
  const success = '#4a8f6b';
  const depth = depthFor('solid', success);
  return (
    <button className="btn-04"
      style={shellStyle({h:48, bg:success, fg:paper, depth})}>
      <span>{label}</span>
      <svg width="16" height="16" viewBox="0 0 16 16" className="btn-04-check" aria-hidden="true">
        <path d="M3 8 L7 12 L13 4" stroke="currentColor" strokeWidth="2" fill="none"
          strokeLinecap="round" strokeLinejoin="round" pathLength="100" />
      </svg>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 05 — Trash lid lifts + shakes (danger ghost)
// ═══════════════════════════════════════════════════════════════════════════
function TrashShakeButton({ ink, paper, label='Delete' }) {
  const danger = '#d05252';
  const depth = depthFor('ghost', danger);
  return (
    <button className="btn-05"
      style={shellStyle({h:48, bg:'transparent', fg:danger, border:danger, borderW:1.25, depth})}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="btn-05-trash">
        <g className="btn-05-lid" style={{transformOrigin:'8px 4px'}}>
          <path d="M2 4 L14 4 M6 4 L6 2.5 L10 2.5 L10 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        </g>
        <path d="M3.5 5 L4.5 14 L11.5 14 L12.5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M6.5 7.5 L6.5 11.5 M9.5 7.5 L9.5 11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
      <span>{label}</span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 06 — Back arrow slides left
// ═══════════════════════════════════════════════════════════════════════════
function BackSlideButton({ ink, paper, label='Back' }) {
  const depth = depthFor('ghost', ink);
  return (
    <button className="btn-06"
      style={shellStyle({h:44, padX:18, bg:'transparent', fg:ink, border:'rgba(26,21,18,.15)', borderW:1, depth})}>
      <span className="btn-06-arrow" aria-hidden="true" style={{display:'inline-flex', alignItems:'center', position:'relative', width:20, height:12}}>
        <span className="btn-06-line" style={{position:'absolute', right:0, top:5, height:1.5, background:'currentColor', borderRadius:1}} />
        <svg width="12" height="12" viewBox="0 0 12 12" style={{position:'absolute', left:0, top:0}}>
          <path d="M10 6 L2 6 M6 2 L2 6 L6 10" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 07 — Import: arrow drops in from above (tinted)
// ═══════════════════════════════════════════════════════════════════════════
function ImportButton({ primary, ink, label='Import' }) {
  const tint = `${primary}1f`;
  const depth = depthFor('tinted', primary);
  return (
    <button className="btn-07"
      style={shellStyle({h:46, bg:tint, fg:primary, depth})}>
      <span className="btn-07-box" aria-hidden="true" style={{position:'relative', display:'inline-flex', width:16, height:16, overflow:'hidden'}}>
        <svg width="16" height="16" viewBox="0 0 16 16" className="btn-07-arrow" style={{position:'absolute', inset:0}}>
          <path d="M8 2 L8 11 M4 7 L8 11 L12 7" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <svg width="16" height="16" viewBox="0 0 16 16" style={{position:'absolute', inset:0}}>
          <path d="M2 12 L2 14 L14 14 L14 12" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 08 — Export: arrow lifts out up-right (tinted)
// ═══════════════════════════════════════════════════════════════════════════
function ExportButton({ primary, ink, label='Export' }) {
  const tint = `${primary}1f`;
  const depth = depthFor('tinted', primary);
  return (
    <button className="btn-08"
      style={shellStyle({h:46, bg:tint, fg:primary, depth})}>
      <span className="btn-08-box" aria-hidden="true" style={{position:'relative', display:'inline-flex', width:16, height:16}}>
        <svg width="16" height="16" viewBox="0 0 16 16" style={{position:'absolute', inset:0}}>
          <path d="M2 9 L2 14 L14 14 L14 9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
        </svg>
        <svg width="16" height="16" viewBox="0 0 16 16" className="btn-08-arrow" style={{position:'absolute', inset:0}}>
          <path d="M8 11 L8 2 M4 6 L8 2 L12 6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 09 — Loading: text swaps to spinner on hover (solid)
// ═══════════════════════════════════════════════════════════════════════════
function LoadingButton({ primary, paper, label='Save' }) {
  const depth = depthFor('solid', primary);
  return (
    <button className="btn-09"
      style={shellStyle({h:48, bg:primary, fg:paper, depth})}>
      <span className="btn-09-label">{label}</span>
      <span className="btn-09-spinner" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 18 18">
          <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeOpacity=".3" strokeWidth="2" fill="none"/>
          <path d="M9 2.5 A6.5 6.5 0 0 1 15.5 9" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
        </svg>
      </span>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 10 — Icon-only round: plus rotates into × (solid)
// ═══════════════════════════════════════════════════════════════════════════
function PlusRotateButton({ primary, paper }) {
  const depth = depthFor('solid', primary);
  return (
    <button className="btn-10" aria-label="Add"
      style={{...shellStyle({h:48, padX:0, radius:999, bg:primary, fg:paper, depth}), width:48}}>
      <svg width="20" height="20" viewBox="0 0 20 20" className="btn-10-icon" aria-hidden="true">
        <path d="M10 4 L10 16 M4 10 L16 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 11 — Text link: underline sweeps in from left
// ═══════════════════════════════════════════════════════════════════════════
function LinkSweepButton({ primary, ink, label='Learn more' }) {
  return (
    <button className="btn-11"
      style={{
        appearance:'none', border:0, background:'transparent', padding:'6px 0',
        color:ink, cursor:'pointer',
        font:'600 15px/1 Inter, ui-sans-serif, system-ui, sans-serif',
        letterSpacing:'.01em', position:'relative', display:'inline-flex', alignItems:'center', gap:6,
      }}>
      <span>{label}</span>
      <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true" style={{opacity:.6}}>
        <path d="M1 5 L10 5 M6 1 L10 5 L6 9" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <span className="btn-11-underline" style={{
        position:'absolute', left:0, right:0, bottom:0, height:1.5,
        background:primary, transform:'scaleX(0)', transformOrigin:'left center',
        transition:'transform .5s cubic-bezier(.55,.05,.3,1)'
      }} />
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 12 — Disabled (state demo, no motion)
// ═══════════════════════════════════════════════════════════════════════════
function DisabledButton({ ink, label='Unavailable' }) {
  return (
    <button disabled
      style={{
        height:48, padding:'0 24px', border:0, borderRadius:10,
        background:'rgba(26,21,18,.08)', color:'rgba(26,21,18,.35)',
        font:'600 15px/1 Inter, ui-sans-serif, system-ui, sans-serif',
        letterSpacing:'.01em', cursor:'not-allowed',
        boxShadow:'inset 0 0 0 1px rgba(26,21,18,.05)',
      }}>
      {label}
    </button>
  );
}

// ── Stylesheet ─────────────────────────────────────────────────────────────
const __BC_STYLE = `
/* Shared hover lift for all buttons with --sh-hover */
button[class^="btn-"]:not(:disabled):hover{
  transform: translateY(-2px);
  box-shadow: var(--sh-hover) !important;
}
button[class^="btn-"]:not(:disabled):active{
  transform: translateY(1px);
  transition-duration:.08s;
}

/* 01 — Plane flyby */
.btn-01 .fx-trail{ stroke-dasharray: 100 100; stroke-dashoffset: 100; opacity:0; }
.btn-01 .fx-plane{ opacity:0; }
.btn-01:hover .fx-planefly .fx-trail{ animation: pf-trail 1000ms cubic-bezier(.55,.05,.3,1) forwards; }
.btn-01:hover .fx-planefly .fx-plane{ animation: pf-plane 1000ms cubic-bezier(.55,.05,.3,1) forwards; }
@keyframes pf-trail{ 0%{opacity:1; stroke-dashoffset:100;} 100%{opacity:1; stroke-dashoffset:0;} }
@keyframes pf-plane{ 0%{opacity:1; offset-distance:0%;} 100%{opacity:1; offset-distance:100%;} }

/* 02 — Arrow slide right */
.btn-02 .btn-02-arrow{ transition: transform .35s cubic-bezier(.55,.05,.3,1); }
.btn-02 .btn-02-line{ width:0; right:12px; transition: width .35s cubic-bezier(.55,.05,.3,1); }
.btn-02:hover .btn-02-arrow{ transform: translateX(4px); }
.btn-02:hover .btn-02-line{ width:14px; }

/* 03 — Chevron steps */
.btn-03-chev .chev-a, .btn-03-chev .chev-b{ transition: transform .4s cubic-bezier(.55,.05,.3,1), opacity .4s; }
.btn-03-chev .chev-a{ transform: translateX(0); }
.btn-03-chev .chev-b{ transform: translateX(-14px); opacity:0; }
.btn-03:hover .btn-03-chev .chev-a{ transform: translateX(14px); opacity:0; }
.btn-03:hover .btn-03-chev .chev-b{ transform: translateX(0); opacity:1; }

/* 04 — Check draws in */
.btn-04-check{ margin-left:-4px; }
.btn-04-check path{ stroke-dasharray:100; stroke-dashoffset:100; transition: stroke-dashoffset .45s cubic-bezier(.55,.05,.3,1); }
.btn-04:hover .btn-04-check path{ stroke-dashoffset:0; }

/* 05 — Trash lid lifts + shakes */
.btn-05-lid{ transition: transform .3s cubic-bezier(.55,.05,.3,1); }
.btn-05:hover .btn-05-lid{ transform: rotate(-18deg) translateX(-1px); }
.btn-05:hover .btn-05-trash{ animation: tr-shake .5s cubic-bezier(.36,.07,.19,.97) .25s; }
@keyframes tr-shake{
  0%,100%{ transform: translateX(0);}
  20%{ transform: translateX(-1px) rotate(-2deg);}
  40%{ transform: translateX(1px) rotate(2deg);}
  60%{ transform: translateX(-1px) rotate(-1deg);}
  80%{ transform: translateX(1px) rotate(1deg);}
}

/* 06 — Back arrow slides left */
.btn-06 .btn-06-arrow{ transition: transform .35s cubic-bezier(.55,.05,.3,1); }
.btn-06 .btn-06-line{ width:0; left:12px; transition: width .35s cubic-bezier(.55,.05,.3,1); }
.btn-06:hover .btn-06-arrow{ transform: translateX(-4px); }
.btn-06:hover .btn-06-line{ width:12px; }

/* 07 — Import arrow drops in */
.btn-07-arrow{ transition: transform .4s cubic-bezier(.55,.05,.3,1), opacity .3s; }
.btn-07:hover .btn-07-arrow{ animation: imp-drop .5s cubic-bezier(.55,.05,.3,1); }
@keyframes imp-drop{
  0%{ transform: translateY(-12px); opacity:0; }
  40%{ opacity:1; }
  100%{ transform: translateY(0); opacity:1; }
}

/* 08 — Export arrow lifts straight up and fades, then drops back in */
.btn-08 .btn-08-box{ overflow:hidden; }
.btn-08-arrow{ transition: transform .4s cubic-bezier(.55,.05,.3,1), opacity .3s; }
.btn-08:hover .btn-08-arrow{ animation: exp-lift .55s cubic-bezier(.55,.05,.3,1); }
@keyframes exp-lift{
  0%{   transform: translateY(0);    opacity:1; }
  50%{  transform: translateY(-14px); opacity:0; }
  51%{  transform: translateY(14px);  opacity:0; }
  100%{ transform: translateY(0);    opacity:1; }
}

/* 09 — Loading: swap label for spinner */
.btn-09-label{ transition: opacity .2s, transform .3s cubic-bezier(.55,.05,.3,1); }
.btn-09-spinner{ position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
  opacity:0; transform: scale(.6); transition: opacity .2s, transform .3s cubic-bezier(.55,.05,.3,1); }
.btn-09-spinner svg{ animation: sp-rot 900ms linear infinite; animation-play-state: paused; }
.btn-09:hover .btn-09-label{ opacity:0; transform: scale(.9); }
.btn-09:hover .btn-09-spinner{ opacity:1; transform: scale(1); }
.btn-09:hover .btn-09-spinner svg{ animation-play-state: running; }
@keyframes sp-rot{ to{ transform: rotate(360deg); } }

/* 10 — Plus rotates into × */
.btn-10-icon{ transition: transform .35s cubic-bezier(.55,.05,.3,1); }
.btn-10:hover .btn-10-icon{ transform: rotate(135deg); }

/* 11 — Underline sweep */
.btn-11:hover .btn-11-underline{ transform: scaleX(1); }
`;
if (typeof document !== 'undefined' && !document.getElementById('bc-style')) {
  const s = document.createElement('style');
  s.id = 'bc-style'; s.textContent = __BC_STYLE;
  document.head.appendChild(s);
}

Object.assign(window, {
  PlaneFlybyButton, ArrowSlideButton, ChevronStepButton, CheckDrawButton,
  TrashShakeButton, BackSlideButton, ImportButton, ExportButton,
  LoadingButton, PlusRotateButton, LinkSweepButton, DisabledButton,
});

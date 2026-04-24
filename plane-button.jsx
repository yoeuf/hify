// plane-button.jsx — Plane flyby button (path-based)
//
// On hover, a small plane travels along an SVG curve that:
//   - starts flat BELOW the button's bottom edge (left side)
//   - ends arcing UP past the top-right corner
// The plane rides the path end with a subtle rotation matching the tangent,
// and the contrail is drawn in behind it as the plane progresses.
// The label is untouched — the whole flight sits in an overflow-visible
// overlay around the button, not inside it.
//
// Variants: solid | ghost | ticket | split
// Sizes:    sm | md | lg

const PlaneIcon = ({ size = 22, color = 'currentColor' }) => (
  // Plane silhouette pointing RIGHT. Symmetric about the horizontal axis
  // (swept wings top + bottom), nose at right edge. The offset-rotate
  // on the path will tilt it naturally as it rides the arc.
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    aria-hidden="true"
    style={{ display:'block', overflow:'visible', filter:`drop-shadow(0 0 4px ${color}55) drop-shadow(0 0 1.5px ${color}88)` }}
  >
    <g fill={color}>
      {/* Nose at right (x=60), tail at left (x=11). Wings sweep back. */}
      <path d="M60 32
               C 60 30, 58 29, 54 28.8
               L 42 28.2
               L 30 6
               L 25 6
               L 31 28.8
               L 20 29.2
               L 14 22
               L 11 22
               L 14 30.8
               L 11 31.6
               L 11 32.4
               L 14 33.2
               L 11 42
               L 14 42
               L 20 34.8
               L 31 35.2
               L 25 58
               L 30 58
               L 42 35.8
               L 54 35.2
               C 58 35, 60 34, 60 32 Z" />
    </g>
  </svg>
);

const TicketTicks = ({ side = 'left', color }) => (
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

const sizeMap = {
  sm: { h: 38, padX: 22, font: 13, plane: 16, trail: 2,   tag: 10 },
  md: { h: 52, padX: 30, font: 15, plane: 20, trail: 2.5, tag: 11 },
  lg: { h: 68, padX: 40, font: 18, plane: 26, trail: 3,   tag: 12 },
};

function PlaneButton({
  children = 'Click me',
  variant = 'solid',
  size = 'md',
  primary = '#F06A6A',
  accent = '#F2A93B',
  ink = '#1A1512',
  paper = '#FFFFFF',
  speed = 1100,
  planeSize,
  trailWidth,
  trailStyle = 'solid', // "solid" | "dashed"
  replay = 'reset',
  destination = 'ALG → CDG',
  onClick,
}){
  const sz = sizeMap[size] || sizeMap.md;
  const planePx = planeSize ?? sz.plane;
  const trailPx = trailWidth ?? sz.trail;

  const [flightKey, setFlightKey] = React.useState(0);
  const [flying, setFlying] = React.useState(false);

  const startFlight = () => {
    if (flying && replay === 'once') return;
    setFlightKey(k => k + 1);
    setFlying(true);
  };
  const resetOnLeave = () => { if (replay === 'reset') setFlying(false); };

  const theme = React.useMemo(() => {
    switch (variant) {
      case 'ghost':
        return { bg:'transparent', border:ink, borderW:1.25, fg:ink,
                 planeColor:primary, trailColor:primary };
      case 'ticket':
        return { bg:paper, border:'rgba(26,21,18,.14)', borderW:.75, fg:ink,
                 planeColor:primary, trailColor:primary };
      case 'split':
        return { bg:ink, border:ink, borderW:0, fg:paper,
                 planeColor:primary, trailColor:primary };
      case 'solid':
      default:
        return { bg:primary, border:primary, borderW:0, fg:paper,
                 planeColor:primary, trailColor:primary };
    }
  }, [variant, primary, accent, ink, paper]);

  const isTicket = variant === 'ticket';
  const isSplit  = variant === 'split';

  // ── Flight-overlay geometry ─────────────────────────────────────────────
  // The overlay is a bounding box around the button + extra room on the
  // right and top so the plane can arc out above the top-right corner.
  // Widths/heights are in px; the SVG viewBox maps 1:1 to these.
  //
  // Layout (with pad values below):
  //   ┌──────────── overlay ────────────────┐   pad-top
  //   │  ┌─ button ─────────────┐           │
  //   │  │   label text         │           │
  //   │  └──────────────────────┘           │
  //   │   ─────────────────────────╲        │   pad-bot (trail under button)
  //   │                              ╲_     │
  //   └───────────────────────────────────┘   pad-right (arc out)
  const padL   = 4;
  const padR   = Math.round(sz.h * 0.45);  // less far-right travel
  const padTop = Math.round(sz.h * 0.03);
  const padBot = Math.round(sz.h * 0.55);

  // The path is defined in overlay-local coords. We don't know the button's
  // width up front (depends on label) so we use percentage-relative geometry
  // via a viewBox + preserveAspectRatio="none" on the SVG. We lay out the
  // path in a 1000×H user space and let it stretch horizontally.
  const vbW = 1000;
  const vbH = sz.h + padTop + padBot;

  // Path: start left (below button, flat), run straight to ~72% across,
  // then curve up and to the right, exiting at the top-right corner region.
  // y coords: button bottom line = padTop + sz.h. We put the trail just
  // below it (+padBot*0.35).
  // Trail follows the button's shape: flat under the button, then curves
  // gently up along the button's rounded right edge, ending at about the
  // vertical middle of the button's right side (like a line tracing the
  // bottom then right edge of the button).
  const btnTop    = padTop;
  const btnBot    = padTop + sz.h;
  const btnRight  = vbW - padR;
  const trailY    = btnBot + padBot * 0.7;
  const endX      = btnRight + padR * 0.45;        // shorter rightward travel
  const endY      = btnTop + sz.h * 0.82;
  const curveStartX = vbW * 0.76;
  const cx1 = vbW * 0.90;
  const cy1 = trailY;
  const cx2 = vbW * 0.99;
  const cy2 = btnBot + padBot * 0.15;

  const pathD = `M ${padL} ${trailY}
                 L ${curveStartX} ${trailY}
                 C ${cx1} ${cy1}, ${cx2} ${cy2}, ${endX} ${endY}`;

  // Per-variant depth: layered box-shadow for lift + inner highlight.
  // Solid/split = strong drop shadow + top highlight, ghost/ticket = subtle.
  const depth = React.useMemo(() => {
    const primShadow = `${primary}55`;
    switch (variant) {
      case 'ghost':
        return {
          shadow: `0 1px 2px rgba(26,21,18,.06), 0 4px 10px -4px rgba(26,21,18,.08)`,
          shadowHover: `0 2px 4px rgba(26,21,18,.08), 0 10px 22px -8px rgba(26,21,18,.14)`,
          inset: 'none',
        };
      case 'ticket':
        return {
          shadow: `0 1px 2px rgba(26,21,18,.05), 0 6px 14px -6px rgba(26,21,18,.12)`,
          shadowHover: `0 2px 4px rgba(26,21,18,.07), 0 14px 26px -10px rgba(26,21,18,.18)`,
          inset: `inset 0 1px 0 rgba(255,255,255,.9)`,
        };
      case 'split':
        return {
          shadow: `0 1px 2px rgba(0,0,0,.3), 0 10px 24px -10px rgba(0,0,0,.45)`,
          shadowHover: `0 2px 4px rgba(0,0,0,.35), 0 18px 36px -12px rgba(0,0,0,.55)`,
          inset: `inset 0 1px 0 rgba(255,255,255,.08)`,
        };
      case 'solid':
      default:
        return {
          shadow: `0 1px 2px ${primShadow}, 0 10px 22px -8px ${primShadow}`,
          shadowHover: `0 2px 4px ${primary}66, 0 18px 34px -10px ${primary}77`,
          inset: `inset 0 1px 0 rgba(255,255,255,.25), inset 0 -1px 0 rgba(0,0,0,.08)`,
        };
    }
  }, [variant, primary]);

  const baseStyle = {
    position:'relative',
    display:'inline-flex', alignItems:'stretch',
    height: sz.h, padding:0,
    border: `${theme.borderW}px solid ${theme.border}`,
    borderRadius: isTicket ? 999 : 10,
    background: theme.bg, color: theme.fg,
    font: `600 ${sz.font}px/1 Inter, ui-sans-serif, system-ui, sans-serif`,
    letterSpacing:'.01em',
    cursor:'pointer',
    overflow:'visible',
    outline:'none',
    boxShadow: `${depth.shadow}${depth.inset !== 'none' ? ', ' + depth.inset : ''}`,
    transform: 'translateY(0)',
    transition:'background .2s, box-shadow .25s cubic-bezier(.2,.8,.2,1), transform .25s cubic-bezier(.2,.8,.2,1)',
    '--pb-shadow-hover': `${depth.shadowHover}${depth.inset !== 'none' ? ', ' + depth.inset : ''}`,
  };

  const labelWrap = {
    position:'relative', zIndex:2,
    display:'inline-flex', alignItems:'center',
    padding: `0 ${sz.padX}px`, height:'100%',
    whiteSpace:'nowrap',
  };

  // Unique ID per instance so each button's animation is independent
  const uid = React.useId();
  const pathId = `pb-path-${uid.replace(/:/g,'')}`;

  return (
    <button
      type="button"
      style={baseStyle}
      onMouseEnter={startFlight}
      onMouseLeave={resetOnLeave}
      onFocus={startFlight}
      onBlur={resetOnLeave}
      onClick={onClick}
      data-variant={variant}
      data-size={size}
    >
      {isTicket && <TicketTicks side="left" color={ink} />}
      {isTicket && <TicketTicks side="right" color={ink} />}

      {/* Flight overlay — absolutely positioned AROUND the button */}
      <span
        key={flightKey}
        aria-hidden="true"
        className={flying ? 'pb-fly-on' : ''}
        style={{
          position:'absolute',
          left:  -padL,
          right: -padR,
          top:   -padTop,
          bottom:-padBot,
          pointerEvents:'none',
          zIndex: 0,
          '--speed': `${speed}ms`,
        }}
      >
        <svg
          width="100%" height="100%"
          viewBox={`0 0 ${vbW} ${vbH}`}
          preserveAspectRatio="none"
          style={{ overflow:'visible', display:'block' }}
        >
          {/* The trail path — invisible by default, drawn in as plane flies */}
          <path
            id={pathId}
            d={pathD}
            fill="none"
            stroke={theme.trailColor}
            strokeWidth={trailPx}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={trailStyle === 'dashed' ? 'pb-trail-path pb-trail-dashed' : 'pb-trail-path'}
            pathLength="100"
          />
        </svg>

        {/* The plane rides the same path via CSS offset-path.
            preserveAspectRatio="none" on the SVG stretches horizontally,
            so we mirror that by using the path itself as offset-path with
            the plane absolutely positioned over the overlay. */}
        <PlaneRider
          d={pathD}
          vbW={vbW}
          vbH={vbH}
          planePx={planePx}
          planeColor={theme.planeColor}
        />
      </span>

      {/* Label */}
      {isSplit ? (
        <>
          <span style={{...labelWrap, paddingRight: sz.padX * .7}}>{children}</span>
          <span style={{
            position:'relative', zIndex:2,
            display:'inline-flex', alignItems:'center',
            padding:`0 ${sz.padX}px`,
            borderLeft:`1px dashed ${paper}44`,
            fontFamily:'JetBrains Mono, ui-monospace, monospace',
            fontWeight:500, fontSize:sz.tag,
            letterSpacing:'.08em', textTransform:'uppercase',
            color: accent,
          }}>{destination}</span>
        </>
      ) : (
        <span style={labelWrap}>{children}</span>
      )}
    </button>
  );
}

// ── PlaneRider ──────────────────────────────────────────────────────────────
// The plane has to follow the exact same curve as the SVG trail. SVG offset-
// path with preserveAspectRatio="none" stretching is a mess; instead we
// measure the overlay's real pixel size and build a path in *pixel* coords
// that matches what the SVG draws, then use CSS offset-path on that.
function PlaneRider({ d, vbW, vbH, planePx, planeColor }) {
  const wrapRef = React.useRef(null);
  const [offsetPath, setOffsetPath] = React.useState(null);

  React.useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width  / vbW;
      const sy = r.height / vbH;
      // Rescale the M/L/C path commands into px-space.
      const scaled = d.replace(/([MLCmlc])\s*([^MLCmlc]*)/g, (_, cmd, nums) => {
        const parts = nums.trim().split(/[\s,]+/).filter(Boolean).map(Number);
        const out = [];
        for (let i = 0; i < parts.length; i += 2) {
          out.push((parts[i] * sx).toFixed(2));
          out.push((parts[i+1] * sy).toFixed(2));
        }
        return cmd + ' ' + out.join(' ');
      });
      setOffsetPath(`path("${scaled}")`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [d, vbW, vbH]);

  return (
    <span ref={wrapRef} style={{position:'absolute', inset:0}}>
      {offsetPath && (
        <span
          className="pb-plane-rider"
          style={{
            position:'absolute',
            left:0, top:0,
            width: planePx, height: planePx,
            // Tail-anchor: put the plane's TAIL where the trail-tip currently
            // is (i.e. shift the whole plane BACKWARD by ~one plane-length
            // along the tangent). The plane's nose leads, the tail meets the
            // growing trail end — the trail visually emerges from the tail.
            // Nose-x in svg = 60/64 ≈ 0.94; tail-x = 11/64 ≈ 0.17.
            // To put tail(17%) on the path point, shift left by 17% of width.
            marginLeft: -planePx * 0.17,
            marginTop:  -planePx / 2,
            color: planeColor,
            offsetPath,
            WebkitOffsetPath: offsetPath,
            offsetRotate: 'auto',
            WebkitOffsetRotate: 'auto',
            offsetDistance: '0%',
          }}
        >
          <PlaneIcon size={planePx} color={planeColor} />
        </span>
      )}
    </span>
  );
}

// ── stylesheet ─────────────────────────────────────────────────────────────
const __PB_STYLE = `
/* Hover lift + active press — gives the button real depth feedback */
button[data-variant]:hover{
  transform: translateY(-1px) !important;
  box-shadow: var(--pb-shadow-hover) !important;
}
button[data-variant]:active{
  transform: translateY(0) !important;
  transition-duration: .08s !important;
}

/* pathLength="100" normalizes the path so dasharray/offset use 0..100 units
   regardless of the path's actual pixel length. */
.pb-trail-path{
  stroke-dasharray: 100 100;
  stroke-dashoffset: 100;
  opacity: 0;
}
.pb-trail-path.pb-trail-dashed{
  stroke-dasharray: 2 3;
  stroke-dashoffset: 100;
}
.pb-fly-on .pb-trail-path{
  animation: pb-trail-draw var(--speed, 1100ms) cubic-bezier(.55,.05,.3,1) forwards;
}
.pb-fly-on .pb-plane-rider{
  animation: pb-plane-ride var(--speed, 1100ms) cubic-bezier(.55,.05,.3,1) forwards;
}

/* Draw the stroke in IN LOCKSTEP with the plane — same timing/easing as
   pb-plane-ride so the trail tip never gets ahead of the plane. */
@keyframes pb-trail-draw{
  0%   { opacity: 1; stroke-dashoffset: 100; }
  100% { opacity: 1; stroke-dashoffset: 0; }
}

@keyframes pb-plane-ride{
  0%   { offset-distance: 0%;   opacity: 1; }
  100% { offset-distance: 100%; opacity: 1; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('pb-style')) {
  const s = document.createElement('style');
  s.id = 'pb-style';
  s.textContent = __PB_STYLE;
  document.head.appendChild(s);
}

Object.assign(window, { PlaneButton, PlaneIcon });

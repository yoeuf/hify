/**
 * Toast — Meridian Aero theme
 * ----------------------------
 * Paper-feel flight-strip toasts with mono kicker, tone rail, and hairline
 * countdown. Five tones (success, error, warning, info, flight). Hover to
 * pause. Stacks with overflow drop. Six viewport positions.
 *
 * Usage:
 *   <ToastProvider position="top-right" max={4} defaultDuration={5000}>
 *     <App />
 *   </ToastProvider>
 *
 *   const toast = useToast();
 *   toast.success('Saved.', { description: '…' });
 *   toast.error('Failed.', { action: { label: 'Retry', onClick } });
 *   toast.warning('Nearing limit.');
 *   toast.info('FYI.');
 *   toast({ title:'Custom', tone:'flight', kicker:'AQ-204',
 *           duration: Infinity });
 *   toast.dismiss(id);
 *   toast.dismissAll();
 */

import React, {
  createContext, useCallback, useContext, useEffect,
  useMemo, useRef, useState, type ReactNode,
} from 'react';

// ── Types ──────────────────────────────────────────────────────────────────
export type ToastTone = 'success' | 'error' | 'warning' | 'info' | 'flight';
export type ToastPosition =
  | 'top-right' | 'top-left' | 'top-center'
  | 'bottom-right' | 'bottom-left' | 'bottom-center';

export interface ToastAction {
  label: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** When true (default), clicking the action also dismisses the toast. */
  dismissOnClick?: boolean;
}

export interface ToastOptions {
  id?: string;
  tone?: ToastTone;
  title?: string;
  description?: string;
  /** Mono uppercase tag shown above the title. Defaults per tone. */
  kicker?: string | null;
  action?: ToastAction;
  /** ms; pass `Infinity` for no auto-dismiss. Default from provider. */
  duration?: number;
  /** Show the ✕ button. Default true. */
  dismissible?: boolean;
}

interface InternalToast extends Required<Omit<ToastOptions, 'action' | 'kicker'>> {
  action: ToastAction | null;
  kicker: string | null;
  leaving: boolean;
}

export interface ToastApi {
  (opts: ToastOptions): string;
  success: (title: string, opts?: Omit<ToastOptions, 'tone' | 'title'>) => string;
  error:   (title: string, opts?: Omit<ToastOptions, 'tone' | 'title'>) => string;
  warning: (title: string, opts?: Omit<ToastOptions, 'tone' | 'title'>) => string;
  info:    (title: string, opts?: Omit<ToastOptions, 'tone' | 'title'>) => string;
  flight:  (title: string, opts?: Omit<ToastOptions, 'tone' | 'title'>) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

export interface ToastProviderProps {
  children: ReactNode;
  position?: ToastPosition;
  max?: number;
  defaultDuration?: number;
}

// ── Context ────────────────────────────────────────────────────────────────
const ToastContext = createContext<ToastApi | null>(null);

let __toastSeq = 0;
const nextId = () => `t-${++__toastSeq}-${Date.now().toString(36)}`;

// ── Tone palette ───────────────────────────────────────────────────────────
type ToneSpec = {
  accent: string;
  accentSoft: string;
  bg: string;
  border: string;
  icon: 'plane' | 'check' | 'bang' | 'alert' | 'info';
  kickerDefault: string;
};

const TONES: Record<ToastTone, ToneSpec> = {
  flight: {
    accent: '#1A1A17',
    accentSoft: 'rgba(26,26,23,.08)',
    bg: '#FFFFFF',
    border: 'rgba(26,26,23,.12)',
    icon: 'plane',
    kickerDefault: 'NOTAM',
  },
  success: {
    accent: '#3F7A57',
    accentSoft: 'rgba(63,122,87,.10)',
    bg: '#FFFFFF',
    border: 'rgba(63,122,87,.30)',
    icon: 'check',
    kickerDefault: 'CLEARED',
  },
  error: {
    accent: '#C0392B',
    accentSoft: 'rgba(192,57,43,.10)',
    bg: '#FFFFFF',
    border: 'rgba(192,57,43,.32)',
    icon: 'bang',           // ← red exclamation mark, not an ✕
    kickerDefault: 'GROUNDED',
  },
  warning: {
    accent: '#B8761F',
    accentSoft: 'rgba(184,118,31,.10)',
    bg: '#FFFFFF',
    border: 'rgba(184,118,31,.30)',
    icon: 'alert',
    kickerDefault: 'CAUTION',
  },
  info: {
    accent: '#2C5C8F',
    accentSoft: 'rgba(44,92,143,.10)',
    bg: '#FFFFFF',
    border: 'rgba(44,92,143,.28)',
    icon: 'info',
    kickerDefault: 'ADVISORY',
  },
};

// ── Provider ───────────────────────────────────────────────────────────────
export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  position = 'top-right',
  max = 4,
  defaultDuration = 5000,
}) => {
  const [toasts, setToasts] = useState<InternalToast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((list) => list.map(t => t.id === id ? { ...t, leaving: true } : t));
    setTimeout(() => setToasts((list) => list.filter(t => t.id !== id)), 260);
  }, []);

  const push = useCallback((opts: ToastOptions): string => {
    const id = opts.id ?? nextId();
    const toast: InternalToast = {
      id,
      tone: opts.tone ?? 'flight',
      title: opts.title ?? '',
      description: opts.description ?? '',
      kicker: opts.kicker ?? null,
      action: opts.action ?? null,
      duration: opts.duration ?? defaultDuration,
      dismissible: opts.dismissible ?? true,
      leaving: false,
    };
    setToasts((list) => {
      const next = [toast, ...list];
      return next.length > max ? next.slice(0, max) : next;
    });
    return id;
  }, [defaultDuration, max]);

  const dismissAll = useCallback(() => {
    setToasts((list) => list.map(t => ({ ...t, leaving: true })));
    setTimeout(() => setToasts([]), 260);
  }, []);

  const api = useMemo<ToastApi>(() => {
    const fn = ((opts: ToastOptions) => push(opts)) as ToastApi;
    fn.success = (title, opts={}) => push({ ...opts, title, tone:'success' });
    fn.error   = (title, opts={}) => push({ ...opts, title, tone:'error' });
    fn.warning = (title, opts={}) => push({ ...opts, title, tone:'warning' });
    fn.info    = (title, opts={}) => push({ ...opts, title, tone:'info' });
    fn.flight  = (title, opts={}) => push({ ...opts, title, tone:'flight' });
    fn.dismiss = dismiss;
    fn.dismissAll = dismissAll;
    return fn;
  }, [push, dismiss, dismissAll]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} position={position} />
    </ToastContext.Provider>
  );
};

// ── Hook ───────────────────────────────────────────────────────────────────
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
  return ctx;
}

// ── Icons ──────────────────────────────────────────────────────────────────
interface IconProps { name: ToneSpec['icon']; size?: number; }

const ToastIcon: React.FC<IconProps> = ({ name, size = 12 }) => {
  const common = {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.4,
    strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
    style: { display: 'block', flex: 'none' as const },
  };
  switch (name) {
    case 'check':
      return (<svg {...common}><path d="M3 8.5 L6.5 12 L13 4.5" /></svg>);
    case 'bang':
      // Exclamation mark — solid stem + dot
      return (
        <svg {...common}>
          <path d="M8 3 L8 9.5" strokeWidth={1.8} />
          <circle cx={8} cy={12.25} r={0.9} fill="currentColor" stroke="none" />
        </svg>
      );
    case 'alert':
      return (<svg {...common}>
        <path d="M8 2.5 L14 13 H2 Z" />
        <path d="M8 6.5 L8 9.25 M8 11 L8 11.5" />
      </svg>);
    case 'info':
      return (<svg {...common}>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 7 L8 11 M8 5 L8 5.5" />
      </svg>);
    case 'plane':
    default:
      return (<svg {...common}>
        <path
          d="M8 2 L9.25 8 L14 10 V11 L9 10.25 L8.5 13.25 L10 14 V14.75 L8 14.25 L6 14.75 V14 L7.5 13.25 L7 10.25 L2 11 V10 L6.75 8 Z"
          fill="currentColor" stroke="none"
        />
      </svg>);
  }
};

const CloseIcon: React.FC<{ size?: number }> = ({ size = 11 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none"
    stroke="currentColor" strokeWidth={1.4}
    strokeLinecap="round" strokeLinejoin="round"
    style={{ display: 'block' }}>
    <path d="M4 4 L12 12 M12 4 L4 12" />
  </svg>
);

// ── Viewport ───────────────────────────────────────────────────────────────
function parsePosition(p: ToastPosition): ['left' | 'right' | 'center', 'top' | 'bottom'] {
  const [vert, horiz] = p.split('-') as ['top' | 'bottom', 'left' | 'right' | 'center'];
  return [horiz === 'center' ? 'center' : (horiz ?? 'right'), vert ?? 'top'];
}

interface ViewportProps {
  toasts: InternalToast[];
  dismiss: (id: string) => void;
  position: ToastPosition;
}

const ToastViewport: React.FC<ViewportProps> = ({ toasts, dismiss, position }) => {
  const [horiz, vert] = parsePosition(position);
  const stackStyle: React.CSSProperties = {
    position: 'fixed',
    zIndex: 9999,
    display: 'flex',
    flexDirection: vert === 'bottom' ? 'column-reverse' : 'column',
    gap: 10,
    padding: 20,
    pointerEvents: 'none',
    [vert]: 0,
    ...(horiz === 'center'
      ? { left: '50%', transform: 'translateX(-50%)' }
      : { [horiz]: 0 }),
    width: 'min(420px, calc(100vw - 32px))',
  };

  return (
    <div style={stackStyle} aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} dismiss={dismiss} originX={horiz} />
      ))}
    </div>
  );
};

// ── Card ───────────────────────────────────────────────────────────────────
interface CardProps {
  toast: InternalToast;
  dismiss: (id: string) => void;
  originX: 'left' | 'right' | 'center';
}

const ToastCard: React.FC<CardProps> = ({ toast, dismiss, originX }) => {
  const tone = TONES[toast.tone];
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(100);
  const elapsedRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!toast.duration || toast.duration === Infinity) return;
    let last = performance.now();
    const tick = (now: number) => {
      if (!paused) elapsedRef.current += (now - last);
      last = now;
      const pct = Math.max(0, 1 - elapsedRef.current / toast.duration);
      setProgress(pct * 100);
      if (elapsedRef.current >= toast.duration) {
        dismiss(toast.id);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [toast.duration, toast.id, dismiss, paused]);

  const shadow =
    '0 1px 2px rgba(26,26,23,.08), 0 4px 12px -2px rgba(26,26,23,.10), 0 18px 36px -12px rgba(26,26,23,.22)';
  const inset = 'inset 0 1px 0 rgba(255,255,255,.85)';
  const slideFrom = originX === 'left' ? -16 : (originX === 'center' ? 0 : 16);

  const cardStyle: React.CSSProperties & Record<string, any> = {
    pointerEvents: 'auto',
    position: 'relative',
    background: tone.bg,
    border: `1px solid ${tone.border}`,
    borderRadius: 12,
    padding: '12px 14px',
    display: 'grid',
    gridTemplateColumns: '20px 1fr auto',
    gap: 12,
    alignItems: 'flex-start',
    boxShadow: `${shadow}, ${inset}`,
    fontFamily: "'Inter Tight', Inter, ui-sans-serif, system-ui, sans-serif",
    color: '#1A1A17',
    overflow: 'hidden',
    transformOrigin: originX === 'left' ? 'left center' : 'right center',
    animation: toast.leaving
      ? `toast-out 240ms cubic-bezier(.55,.05,.3,1) forwards`
      : `toast-in 320ms cubic-bezier(.2,.8,.2,1) backwards`,
    '--tx-from': `${slideFrom}px`,
    '--ty-from': `-8px`,
  };

  const kickerText = toast.kicker || tone.kickerDefault;
  const isAlertish = toast.tone === 'error' || toast.tone === 'warning';

  return (
    <div
      role={isAlertish ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      style={cardStyle}
    >
      <span aria-hidden="true" style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
        background: tone.accent, borderRadius: '12px 0 0 12px',
      }} />

      <span aria-hidden="true" style={{
        marginTop: 2,
        width: 20, height: 20, borderRadius: 999,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        background: tone.accentSoft, color: tone.accent,
      }}>
        <ToastIcon name={tone.icon} size={12} />
      </span>

      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <span style={{
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            fontSize: 9.5, letterSpacing: '.12em', textTransform: 'uppercase',
            color: tone.accent, fontWeight: 600,
          }}>{kickerText}</span>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 9.5, color: '#A09A8E', letterSpacing: '.06em',
          }}>{nowStamp()}</span>
        </div>

        <div style={{
          fontSize: 14, fontWeight: 600, lineHeight: 1.3,
          letterSpacing: '-.005em', color: '#1A1A17', textWrap: 'pretty',
        }}>{toast.title}</div>

        {toast.description && (
          <div style={{
            fontSize: 13, lineHeight: 1.45, color: '#5A5A54', textWrap: 'pretty', marginTop: 1,
          }}>{toast.description}</div>
        )}

        {toast.action && (
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={(e) => {
                toast.action?.onClick?.(e);
                if (toast.action?.dismissOnClick !== false) dismiss(toast.id);
              }}
              style={{
                appearance: 'none', border: `1px solid ${tone.accent}`, background: 'transparent',
                color: tone.accent, borderRadius: 8, padding: '6px 12px',
                font: `600 12px/1 Inter, system-ui, sans-serif`, letterSpacing: '.02em',
                cursor: 'pointer', textTransform: 'uppercase',
                transition: 'background .15s, color .15s',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = tone.accent;
                (e.currentTarget as HTMLButtonElement).style.color = '#fff';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                (e.currentTarget as HTMLButtonElement).style.color = tone.accent;
              }}
            >
              {toast.action.label}
            </button>
          </div>
        )}
      </div>

      {toast.dismissible && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => dismiss(toast.id)}
          style={{
            appearance: 'none', border: 0, background: 'transparent',
            width: 22, height: 22, borderRadius: 6, cursor: 'pointer',
            color: '#A09A8E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginTop: -2, marginRight: -4,
            transition: 'background .15s, color .15s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(26,26,23,.06)';
            (e.currentTarget as HTMLButtonElement).style.color = '#1A1A17';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
            (e.currentTarget as HTMLButtonElement).style.color = '#A09A8E';
          }}
        >
          <CloseIcon size={11} />
        </button>
      )}

      {toast.duration !== Infinity && (
        <span aria-hidden="true" style={{
          position: 'absolute', left: 3, right: 0, bottom: 0, height: 1.5,
          background: tone.accent, opacity: .55,
          transform: `scaleX(${progress / 100})`,
          transformOrigin: 'left center',
          transition: paused ? 'none' : 'transform 60ms linear',
        }} />
      )}
    </div>
  );
};

function nowStamp(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}Z`;
}

// ── Stylesheet (idempotent) ────────────────────────────────────────────────
const STYLE_ID = 'meridian-toast-style';
const CSS = `
@keyframes toast-in {
  0%   { opacity: 0; transform: translate(var(--tx-from), var(--ty-from)) scale(.96); }
  60%  { opacity: 1; }
  100% { opacity: 1; transform: translate(0, 0) scale(1); }
}
@keyframes toast-out {
  0%   { opacity: 1; transform: translate(0, 0) scale(1); max-height: 240px; margin-bottom: 10px; padding-top: 12px; padding-bottom: 12px; }
  100% { opacity: 0; transform: translate(var(--tx-from), 0) scale(.94); max-height: 0; margin-bottom: 0; padding-top: 0; padding-bottom: 0; border-width: 0; }
}
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

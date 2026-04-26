/**
 * TrashShakeButton
 * -----------------
 * A ghost (outline) danger button. On hover, the trash-can lid lifts &
 * tilts, then the whole icon shakes briefly — telegraphing a destructive
 * action without committing to it.
 *
 * Motion: lid tilts (~300ms) + shake (~500ms with .25s delay)
 * Use for: delete, remove, discard, archive-permanently.
 */

import React from 'react';

export interface TrashShakeButtonProps {
  /** Visible button text. Default: "Delete". */
  label?: string;
  /** Danger color (border, text, icon). Default: "#D05252". */
  danger?: string;
  /** Click handler. */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Native disabled state. */
  disabled?: boolean;
  /** Optional className passthrough. */
  className?: string;
  /** Compact mode for smaller layouts. */
  compact?: boolean;
  /** Custom styles. */
  style?: React.CSSProperties;
}

const TrashShakeButton: React.FC<TrashShakeButtonProps> = ({
  label = 'Delete',
  danger = '#D05252',
  onClick,
  disabled,
  className,
  compact,
  style: styleProp,
}) => {
  // Ghost depth: subtle ambient shadow only — no fill.
  const shadow = `0 1px 2px rgba(26,21,18,.08), 0 4px 10px -2px rgba(26,21,18,.1), 0 12px 28px -8px rgba(26,21,18,.14)`;
  const shadowHover = `0 2px 4px rgba(26,21,18,.12), 0 8px 18px -4px rgba(26,21,18,.16), 0 22px 44px -12px rgba(26,21,18,.22)`;
  const inset = 'inset 0 1px 0 rgba(255,255,255,.6)';

  const style: React.CSSProperties & Record<string, any> = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: compact ? 6 : 10,
    height: compact ? 32 : 48,
    padding: compact ? '0 12px' : '0 24px',
    border: `1.25px solid ${danger}`,
    borderRadius: compact ? 8 : 10,
    background: 'transparent',
    color: danger,
    font: `600 ${compact ? '12px' : '15px'}/1 Inter, ui-sans-serif, system-ui, sans-serif`,
    letterSpacing: '.01em',
    cursor: disabled ? 'not-allowed' : 'pointer',
    outline: 'none',
    overflow: 'hidden',
    isolation: 'isolate',
    boxShadow: compact ? 'none' : `${shadow}, ${inset}`,
    transition:
      'box-shadow .25s cubic-bezier(.2,.8,.2,1), transform .25s cubic-bezier(.2,.8,.2,1)',
    '--sh-hover': compact ? 'none' : `${shadowHover}, ${inset}`,
    ...styleProp,
  };

  return (
    <button
      type="button"
      className={`btn-trash-shake ${className ?? ''}`}
      style={style}
      onClick={onClick}
      disabled={disabled}
    >
      <svg width={compact ? "14" : "16"} height={compact ? "14" : "16"} viewBox="0 0 16 16" aria-hidden="true" className="btn-trash-shake__icon">
        <g className="btn-trash-shake__lid" style={{ transformOrigin: '8px 4px' }}>
          <path
            d="M2 4 L14 4 M6 4 L6 2.5 L10 2.5 L10 4"
            stroke="currentColor"
            strokeWidth={1.5}
            fill="none"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M3.5 5 L4.5 14 L11.5 14 L12.5 5"
          stroke="currentColor"
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6.5 7.5 L6.5 11.5 M9.5 7.5 L9.5 11.5"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </button>
  );
};

// ── Stylesheet (idempotent) ─────────────────────────────────────────────────
const STYLE_ID = 'btn-trash-shake-style';
const CSS = `
  .btn-trash-shake:not(:disabled):hover {
    transform: translateY(-2px);
    box-shadow: var(--sh-hover) !important;
  }
  .btn-trash-shake:not(:disabled):active {
    transform: translateY(1px);
    transition-duration: .08s;
  }
  .btn-trash-shake__lid {
    transition: transform .3s cubic-bezier(.55,.05,.3,1);
  }
  .btn-trash-shake:hover .btn-trash-shake__lid {
    transform: rotate(-18deg) translateX(-1px);
  }
  .btn-trash-shake:hover .btn-trash-shake__icon {
    animation: btn-trash-shake-kf .5s cubic-bezier(.36,.07,.19,.97) .25s;
  }
  @keyframes btn-trash-shake-kf {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-1px) rotate(-2deg); }
    40% { transform: translateX( 1px) rotate( 2deg); }
    60% { transform: translateX(-1px) rotate(-1deg); }
    80% { transform: translateX( 1px) rotate( 1deg); }
  }
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export default TrashShakeButton;

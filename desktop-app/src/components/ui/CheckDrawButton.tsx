/**
 * CheckDrawButton
 * ----------------
 * A solid-success button. On hover, a checkmark draws itself in (SVG stroke
 * dashoffset animation), suggesting a successful confirmation.
 *
 * Motion: check draws in (~450ms, cubic-bezier(.55,.05,.3,1))
 * Use for: confirm actions, save, accept, mark-complete.
 */

import React from 'react';

export interface CheckDrawButtonProps {
  /** Visible button text. Default: "Confirm". */
  label?: string;
  /** Foreground / icon color (text + check stroke). Default: "#FFFFFF". */
  paper?: string;
  /** Success color used as the button background. Default: "#4A8F6B". */
  success?: string;
  /** Click handler. */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Native disabled state. */
  disabled?: boolean;
  /** Optional className passthrough. */
  className?: string;
  /** Compact mode for smaller layouts. */
  compact?: boolean;
  /** Native button type. */
  type?: 'button' | 'submit' | 'reset';
  /** Custom styles. */
  style?: React.CSSProperties;
}

const CheckDrawButton: React.FC<CheckDrawButtonProps> = ({
  label = 'Confirm',
  paper = '#FFFFFF',
  success = '#4A8F6B',
  onClick,
  disabled,
  className,
  compact,
  type = 'button',
  style: styleProp,
}) => {
  // Layered shadow + inset highlight = soft physical depth
  const shadow = `0 1px 2px ${success}66, 0 4px 8px -2px ${success}55, 0 14px 28px -8px ${success}77, 0 22px 44px -14px ${success}88`;
  const shadowHover = `0 2px 4px ${success}88, 0 8px 16px -4px ${success}77, 0 22px 40px -10px ${success}99, 0 32px 60px -18px ${success}aa`;
  const inset = `inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0,0,0,.14)`;

  const style: React.CSSProperties & Record<string, any> = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: compact ? 6 : 10,
    height: compact ? 32 : 48,
    padding: compact ? '0 12px' : '0 24px',
    border: 0,
    borderRadius: compact ? 8 : 10,
    background: success,
    color: paper,
    font: `600 ${compact ? '12px' : '15px'}/1 Inter, ui-sans-serif, system-ui, sans-serif`,
    letterSpacing: '.01em',
    cursor: disabled ? 'not-allowed' : 'pointer',
    outline: 'none',
    overflow: 'hidden',
    isolation: 'isolate',
    boxShadow: compact ? 'none' : `${shadow}, ${inset}`,
    transition:
      'box-shadow .25s cubic-bezier(.2,.8,.2,1), transform .25s cubic-bezier(.2,.8,.2,1)',
    // CSS var consumed by the stylesheet on :hover
    '--sh-hover': compact ? 'none' : `${shadowHover}, ${inset}`,
    ...styleProp,
  };

  return (
    <button
      type={type}
      className={`btn-check-draw ${className ?? ''}`}
      style={style}
      onClick={onClick}
      disabled={disabled}
    >
      <span>{label}</span>
      <svg width={compact ? "14" : "16"} height={compact ? "14" : "16"} viewBox="0 0 16 16" className="btn-check-draw__check" aria-hidden="true">
        <path
          d="M3 8 L7 12 L13 4"
          stroke="currentColor"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
        />
      </svg>
    </button>
  );
};

// ── Stylesheet (idempotent) ─────────────────────────────────────────────────
const STYLE_ID = 'btn-check-draw-style';
const CSS = `
  .btn-check-draw:not(:disabled):hover {
    transform: translateY(-2px);
    box-shadow: var(--sh-hover) !important;
  }
  .btn-check-draw:not(:disabled):active {
    transform: translateY(1px);
    transition-duration: .08s;
  }
  .btn-check-draw__check { margin-left: -4px; }
  .btn-check-draw__check path {
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
    transition: stroke-dashoffset .45s cubic-bezier(.55,.05,.3,1);
  }
  .btn-check-draw:hover .btn-check-draw__check path { stroke-dashoffset: 0; }
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export default CheckDrawButton;

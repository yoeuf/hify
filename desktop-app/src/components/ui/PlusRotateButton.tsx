/**
 * PlusRotateButton
 * -----------------
 * A circular icon-only button. On hover, the plus glyph rotates 135° and
 * lands as a multiplication × — implying it can also dismiss/close once
 * the related panel is open.
 *
 * Motion: rotate 0° → 135° (~350ms)
 * Use for: add-new (create), inline open/close affordances.
 */

import React from 'react';

export interface PlusRotateButtonProps {
  /** Primary brand color (button fill). Default: "#F06A6A". */
  primary?: string;
  /** Foreground (glyph) color. Default: "#FFFFFF". */
  paper?: string;
  /** Accessible label. Default: "Add". */
  ariaLabel?: string;
  /** Click handler. */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Native disabled state. */
  disabled?: boolean;
  /** Optional className passthrough. */
  className?: string;
  /** Optional inline styles. */
  style?: React.CSSProperties;
}

const PlusRotateButton: React.FC<PlusRotateButtonProps> = ({
  primary = '#F06A6A',
  paper = '#FFFFFF',
  ariaLabel = 'Add',
  onClick,
  disabled,
  className,
  style: userStyle,
}) => {
  const shadow = `0 1px 2px ${primary}66, 0 4px 8px -2px ${primary}55, 0 14px 28px -8px ${primary}77, 0 22px 44px -14px ${primary}88`;
  const shadowHover = `0 2px 4px ${primary}88, 0 8px 16px -4px ${primary}77, 0 22px 40px -10px ${primary}99, 0 32px 60px -18px ${primary}aa`;
  const inset = `inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 0 rgba(0,0,0,.14)`;

  const style: React.CSSProperties & Record<string, any> = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    padding: 0,
    border: 0,
    borderRadius: 999,
    background: primary,
    color: paper,
    cursor: disabled ? 'not-allowed' : 'pointer',
    outline: 'none',
    overflow: 'hidden',
    isolation: 'isolate',
    boxShadow: `${shadow}, ${inset}`,
    transition:
      'box-shadow .25s cubic-bezier(.2,.8,.2,1), transform .25s cubic-bezier(.2,.8,.2,1)',
    '--sh-hover': `${shadowHover}, ${inset}`,
    ...userStyle,
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={`btn-plus-rotate ${className ?? ''}`}
      style={style}
      onClick={onClick}
      disabled={disabled}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" className="btn-plus-rotate__icon" aria-hidden="true">
        <path
          d="M10 4 L10 16 M4 10 L16 10"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
};

// ── Stylesheet (idempotent) ─────────────────────────────────────────────────
const STYLE_ID = 'btn-plus-rotate-style';
const CSS = `
  .btn-plus-rotate:not(:disabled):hover {
    transform: translateY(-2px);
    box-shadow: var(--sh-hover) !important;
  }
  .btn-plus-rotate:not(:disabled):active {
    transform: translateY(1px);
    transition-duration: .08s;
  }
  .btn-plus-rotate__icon {
    transition: transform .35s cubic-bezier(.55,.05,.3,1);
  }
  .btn-plus-rotate:hover .btn-plus-rotate__icon {
    transform: rotate(135deg);
  }
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export default PlusRotateButton;

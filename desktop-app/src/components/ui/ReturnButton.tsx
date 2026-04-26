/**
 * ReturnButton (ghost)
 * --------------------
 * A ghost button. On hover, the back-arrow glides left into the text and
 * the label nudges right to meet it — a single, calm motion.
 *
 * Motion: arrow translates -4px, label translates +2px (~280ms,
 *         cubic-bezier(.55,.05,.3,1)). One-shot, no loop.
 * Use for: back, return, cancel-and-go-back, undo navigation.
 */

import React from 'react';

export interface ReturnButtonProps {
  /** Visible button text. Default: "Return". */
  label?: string;
  /** Foreground color — text, border, arrow. Default: "#1A1A17". */
  ink?: string;
  /** Click handler. */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Native disabled state. */
  disabled?: boolean;
  /** Optional className passthrough. */
  className?: string;
  /** Optional inline styles. */
  style?: React.CSSProperties;
}

const ReturnButton: React.FC<ReturnButtonProps> = ({
  label = 'Return',
  ink = '#1A1A17',
  onClick,
  disabled,
  className,
  style: styleProp,
}) => {
  const style: React.CSSProperties & Record<string, any> = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    padding: '0 18px',
    background: 'transparent',
    color: ink,
    border: `1px solid ${ink}33`,        // hairline at ~20% opacity
    borderRadius: 10,
    font: `600 14px/1 Inter, ui-sans-serif, system-ui, sans-serif`,
    letterSpacing: '.01em',
    cursor: disabled ? 'not-allowed' : 'pointer',
    outline: 'none',
    overflow: 'hidden',
    transition:
      'background-color .18s ease, border-color .18s ease, color .18s ease',
    // CSS vars consumed by the stylesheet
    '--btn-return-ink': ink,
    ...styleProp,
  };

  return (
    <button
      type="button"
      className={`btn-return ${className ?? ''}`}
      style={style}
      onClick={onClick}
      disabled={disabled}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        className="btn-return__icon"
        aria-hidden="true"
      >
        <path
          d="M13 8 L4 8 M4 8 L7.5 4.5 M4 8 L7.5 11.5"
          stroke="currentColor"
          strokeWidth={1.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="btn-return__label">{label}</span>
    </button>
  );
};

// ── Stylesheet (idempotent) ─────────────────────────────────────────────────
const STYLE_ID = 'btn-return-style';
const CSS = `
  .btn-return:not(:disabled):hover {
    background: color-mix(in srgb, var(--btn-return-ink) 6%, transparent);
    border-color: color-mix(in srgb, var(--btn-return-ink) 55%, transparent);
  }
  .btn-return:not(:disabled):active {
    background: color-mix(in srgb, var(--btn-return-ink) 12%, transparent);
  }
  .btn-return:focus-visible {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--btn-return-ink) 22%, transparent);
  }

  /* One-shot glide on hover — arrow slides toward the label, label nudges right */
  .btn-return__icon,
  .btn-return__label {
    transition: transform .28s cubic-bezier(.55,.05,.3,1);
  }
  .btn-return:not(:disabled):hover .btn-return__icon  { transform: translateX(-4px); }
  .btn-return:not(:disabled):hover .btn-return__label { transform: translateX(2px); }

  .btn-return:disabled { opacity: .45; }
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export default ReturnButton;

import React, { useEffect } from 'react';

const CARD_STYLE = `
  .mc-stage{ display: block; isolation: isolate; }
  .mc-card{
    position: relative;
    border-radius: var(--radius-main);
    background: var(--bg-card);
    border: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    overflow: hidden;
    cursor: pointer;
    transition: box-shadow .2s ease, background .2s ease;
  }
  .mc-card:hover{
    background: var(--bg-hover);
    box-shadow: var(--shadow-md);
  }
  .mc-content{ position: relative; height: 100%; display: flex; flex-direction: column; }
`;

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'normal' | 'magic';
  onClick?: () => void;
  style?: React.CSSProperties;
}

export const Card: React.FC<CardProps> & {
  Header: React.FC<{ children: React.ReactNode; className?: string }>;
  Content: React.FC<{ children: React.ReactNode; className?: string }>;
} = ({ children, className = '', onClick, style }) => {
  useEffect(() => {
    if (document.getElementById('mc-card-system-style')) return;
    const el = document.createElement('style');
    el.id = 'mc-card-system-style';
    el.textContent = CARD_STYLE;
    document.head.appendChild(el);
  }, []);

  return (
    <div
      className={`mc-stage ${className}`}
      onClick={onClick}
      style={style}
    >
      <div className="mc-card">
        <div className="mc-content">{children}</div>
      </div>
    </div>
  );
};

Card.Header = ({ children, className = '' }) => (
  <div className={`p-5 border-b border-[var(--border)] ${className}`}>
    {children}
  </div>
);

Card.Content = ({ children, className = '' }) => (
  <div className={`p-5 ${className}`}>
    {children}
  </div>
);

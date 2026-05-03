import React, { useRef, useEffect, useCallback } from 'react';

// Reusing the theme and style constants from your original card.tsx
const CARD_STYLE = `
  .mc-stage{ perspective: 900px; transform-style: preserve-3d; display: block; isolation: isolate; }
  .mc-card{
    position: relative; transform-style: preserve-3d;
    transform: translate3d(0,0, var(--mc-lift, 0px)) rotateX(var(--mc-rx, 0deg)) rotateY(var(--mc-ry, 0deg)) scale(var(--mc-scale, 1));
    transition: transform .25s cubic-bezier(.2,.7,.2,1);
    border-radius: var(--radius-main);
    background: var(--bg-card);
    border: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    overflow: hidden;
  }
  .mc-layer{ position: absolute; inset: 0; border-radius: inherit; pointer-events: none; mix-blend-mode: screen; opacity: 0; transition: opacity .4s ease; }
  .mc-card:hover .mc-layer { opacity: 1; }
  .mc-specular{
    background: radial-gradient(circle 55% at var(--mc-mx, 50%) var(--mc-my, 50%), rgba(255,255,255,0.4) 0%, transparent 60%);
  }
  .mc-content{ position: relative; transform: translateZ(30px); transform-style: preserve-3d; height: 100%; display: flex; flexDirection: column; }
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
} = ({ children, className = '', variant = 'normal', onClick, style }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const target = useRef({ mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 });
  const current = useRef({ mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 });

  const isMagic = variant === 'magic';

  useEffect(() => {
    if (document.getElementById('mc-card-system-style')) return;
    const el = document.createElement('style');
    el.id = 'mc-card-system-style';
    el.textContent = CARD_STYLE;
    document.head.appendChild(el);
  }, []);

  useEffect(() => {
    if (!isMagic) return;
    const tick = () => {
      const e = 0.15;
      const t = target.current;
      const c = current.current;
      c.mx += (t.mx - c.mx) * e;
      c.my += (t.my - c.my) * e;
      c.rx += (t.rx - c.rx) * e;
      c.ry += (t.ry - c.ry) * e;
      c.lift += (t.lift - c.lift) * e;
      c.scale += (t.scale - c.scale) * e;
      if (cardRef.current) {
        cardRef.current.style.setProperty('--mc-mx', c.mx.toFixed(2) + '%');
        cardRef.current.style.setProperty('--mc-my', c.my.toFixed(2) + '%');
        cardRef.current.style.setProperty('--mc-rx', c.rx.toFixed(2) + 'deg');
        cardRef.current.style.setProperty('--mc-ry', c.ry.toFixed(2) + 'deg');
        cardRef.current.style.setProperty('--mc-lift', c.lift.toFixed(2) + 'px');
        cardRef.current.style.setProperty('--mc-scale', c.scale.toFixed(3));
      }
      requestAnimationFrame(tick);
    };
    const id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [isMagic]);

  const onMove = useCallback((e: React.MouseEvent) => {
    if (!isMagic) return;
    const stage = stageRef.current;
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    target.current = { mx: px, my: py, ry: ((px - 50) / 50) * 8, rx: -((py - 50) / 50) * 8, lift: 12, scale: 1.02 };
  }, [isMagic]);

  const onLeave = useCallback(() => {
    target.current = { mx: 50, my: 50, rx: 0, ry: 0, lift: 0, scale: 1 };
  }, []);

  return (
    <div 
      ref={stageRef} 
      className={`mc-stage ${className}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onClick}
      style={style}
    >
      <div ref={cardRef} className={`mc-card ${!isMagic ? 'transition-all duration-300' : ''}`}>
        <div className="mc-content">{children}</div>
        {isMagic && <div className="mc-layer mc-specular" />}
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

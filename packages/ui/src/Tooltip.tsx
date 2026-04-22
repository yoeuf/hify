import React from 'react';

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const Tooltip: React.FC<TooltipProps> = ({ content, children, position = 'top', className = '' }) => {
  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div className={`group relative inline-flex ${className}`}>
      {children}
      <div className={`absolute ${positions[position]} z-[110] opacity-0 invisible scale-90 group-hover:opacity-100 group-hover:visible group-hover:scale-100 origin-center transition-all duration-200 ease-out pointer-events-none whitespace-nowrap px-3 py-1.5 bg-[var(--elevated)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-bold uppercase tracking-wider rounded-[8px] shadow-[var(--shadow-lg)]`}>
        {content}
      </div>
    </div>
  );
};

export default Tooltip;

import React from 'react';

interface PageWrapperProps {
  children: React.ReactNode;
  className?: string;
  maxWidth?: number | string;
  locked?: boolean;
}

export const PageWrapper: React.FC<PageWrapperProps> = ({ 
  children, 
  className = '', 
  maxWidth = 1500,
  locked = false
}) => {
  return (
    <div 
      className={`
        bg-[var(--bg-main)] px-12 pt-28
        ${locked ? 'h-screen overflow-hidden flex flex-col pb-10' : 'min-h-screen pb-20 overflow-y-auto'} 
        ${className}
      `}
      style={{ 
        maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
        margin: '0 auto',
        width: '100%'
      }}
    >
      {children}
    </div>
  );
};

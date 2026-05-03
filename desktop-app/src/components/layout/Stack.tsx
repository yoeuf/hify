import React from 'react';

interface StackProps {
  children: React.ReactNode;
  gap?: number | string;
  className?: string;
  align?: 'start' | 'center' | 'end' | 'stretch';
  direction?: 'column' | 'row';
}

export const Stack: React.FC<StackProps> = ({ 
  children, 
  gap = 24, 
  className = '', 
  align = 'stretch',
  direction = 'column'
}) => {
  return (
    <div 
      className={`flex ${className}`}
      style={{ 
        flexDirection: direction,
        gap: typeof gap === 'number' ? `${gap}px` : gap,
        alignItems: align
      }}
    >
      {children}
    </div>
  );
};

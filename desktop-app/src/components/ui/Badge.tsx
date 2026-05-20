import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'destructive' | 'outline';
  className?: string;
  style?: React.CSSProperties;
}

export const Badge: React.FC<BadgeProps> = ({ 
  children, 
  variant = 'default', 
  className = '',
  style
}) => {
  const variants = {
    default: 'bg-[var(--surface-hover)] text-[var(--text-secondary)] border-[var(--border)]',
    success: 'bg-[var(--color-ok-soft)] text-[var(--color-ok)] border-[var(--color-ok)]/30',
    destructive: 'bg-[var(--primary-soft)] text-[var(--accent-crimson)] border-[var(--primary-soft)]',
    outline: 'bg-transparent text-[var(--text-muted)] border-[var(--border)]',
  };

  return (
    <span 
      className={`
        inline-flex items-center justify-center 
        w-auto h-6 rounded-full px-3
        text-[10px] font-bold uppercase tracking-wider
        border
        ${variants[variant]}
        ${className}
      `}
      style={style}
    >
      {children}
    </span>
  );
};

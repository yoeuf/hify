import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(({ className = '', variant = 'neutral', children, ...props }, ref) => {
  const baseClasses = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    neutral: 'bg-[var(--slate-soft)] text-[var(--text-secondary)] border border-[var(--border)]',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary)] border border-[rgba(228,36,28,0.2)]',
    success: 'bg-[rgba(5,150,105,0.1)] text-[#059669] border border-[rgba(5,150,105,0.2)] dark:text-[#34D399]',
    warning: 'bg-[rgba(217,119,6,0.1)] text-[#D97706] border border-[rgba(217,119,6,0.2)] dark:text-[#FBBF24]',
    danger: 'bg-[rgba(228,36,28,0.1)] text-[var(--danger)] border border-[rgba(228,36,28,0.2)]',
    info: 'bg-[rgba(37,99,235,0.1)] text-[#2563EB] border border-[rgba(37,99,235,0.2)] dark:text-[#60A5FA]',
  };

  const classes = `${baseClasses} ${variants[variant] || variants.neutral} ${className}`.trim().replace(/\s+/g, ' ');

  return (
    <div ref={ref} className={classes} {...props}>
      {children}
    </div>
  );
});

Badge.displayName = 'Badge';

export default Badge;

import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ 
  className = '',
  variant = 'primary', 
  size = 'md', 
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  style,
  ...props 
}, ref) => {
  const baseClasses = 'inline-flex items-center justify-center transition-all duration-240 ease-out focus:outline-none disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap';
  
  const variants = {
    primary: 'bg-[oklch(0.48_0.14_35)] text-white hover:bg-[oklch(0.40_0.14_35)] rounded-[12px] shadow-sm font-bold uppercase tracking-wider',
    secondary: 'bg-white text-[#18160f] border border-[rgba(24,22,15,0.08)] hover:bg-[rgba(24,22,15,0.04)] rounded-[12px] font-semibold',
    outline: 'bg-transparent text-[oklch(0.48_0.14_35)] border-2 border-[oklch(0.48_0.14_35)] hover:bg-[rgba(228,36,28,0.05)] rounded-[12px] font-bold uppercase tracking-wider',
    ghost: 'bg-transparent text-[#18160f] hover:bg-[rgba(24,22,15,0.05)] rounded-[12px] font-semibold',
    danger: 'bg-[#ef4444] text-white hover:bg-[#dc2626] rounded-[12px] shadow-sm font-bold uppercase tracking-wider',
  };

  const sizes = {
    sm: 'h-[32px] px-3 text-[11px] gap-1.5',
    md: 'h-[38px] px-4 text-[12px] gap-2',
    lg: 'h-[46px] px-6 text-[14px] gap-3',
    icon: 'p-2', 
  };

  const classes = `${baseClasses} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`.trim().replace(/\s+/g, ' ');

  return (
    <button 
      ref={ref}
      className={classes} 
      disabled={disabled || isLoading}
      style={{
        fontFamily: "'Inter', -apple-system, sans-serif",
        ...style
      }}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {!isLoading && leftIcon && <span className="inline-flex shrink-0 items-center justify-center">{leftIcon}</span>}
      <span className="truncate">{children}</span>
      {!isLoading && rightIcon && <span className="inline-flex shrink-0 items-center justify-center">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;

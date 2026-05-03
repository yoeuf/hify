import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ 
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
  const baseClasses = 'inline-flex items-center justify-center font-bold transition-all duration-200 ease-out focus:outline-none active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100';
  
  const variants = {
    primary: 'bg-[var(--accent-crimson)] text-white shadow-[0_8px_20px_var(--primary-glow)] hover:translate-y-[-2px] hover:shadow-[0_12px_24px_var(--primary-glow)]',
    secondary: 'bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--border)] shadow-sm hover:bg-[var(--surface-hover)]',
    outline: 'bg-transparent text-[var(--accent-crimson)] border-2 border-[var(--accent-crimson)] hover:bg-[var(--primary-soft)]',
    ghost: 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-main)]',
    danger: 'bg-[var(--danger)] text-white shadow-md hover:bg-[var(--primary-dark)]',
  };

  const sizes = {
    sm: 'text-[12px] h-8 px-4 rounded-lg gap-2',
    md: 'text-[14px] h-[var(--h-unit)] px-6 rounded-[var(--radius-button)] gap-2',
    lg: 'text-[16px] h-12 px-8 rounded-[var(--radius-lg)] gap-3',
    icon: 'w-[var(--h-unit)] h-[var(--h-unit)] rounded-[var(--radius-button)] p-0', 
  };

  const classes = `${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`.trim();

  return (
    <button 
      ref={ref}
      className={classes} 
      disabled={disabled || isLoading}
      style={{
        ...style
      }}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin h-4 w-4 text-current mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {!isLoading && leftIcon && <span className="flex items-center justify-center shrink-0">{leftIcon}</span>}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="flex items-center justify-center shrink-0">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = 'Button';

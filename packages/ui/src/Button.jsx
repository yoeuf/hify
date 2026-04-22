import React from 'react';

const Button = React.forwardRef(({ 
  className = '',
  variant = 'primary', 
  size = 'md', 
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  disabled,
  ...props 
}, ref) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-[12px] transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--background)]';
  
  const variants = {
    primary: 'bg-[var(--primary)] text-white hover:bg-[var(--primary-dark)] active:scale-[0.97] shadow-sm hover:shadow-md focus:ring-[var(--primary)] border border-transparent',
    secondary: 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--border)] active:scale-[0.97] focus:ring-[var(--border-strong)]',
    outline: 'bg-transparent text-[var(--primary)] border-2 border-[var(--primary)] hover:bg-[var(--primary-soft)] active:scale-[0.97] focus:ring-[var(--primary)]',
    ghost: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] active:scale-[0.97] focus:ring-[var(--border)] border border-transparent',
    danger: 'bg-[var(--danger)] text-white hover:bg-[#CC1F18] active:scale-[0.97] shadow-sm hover:shadow-md focus:ring-[var(--danger)] border border-transparent',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2 gap-2',
    lg: 'text-base px-6 py-3 gap-2.5',
    icon: 'p-2', 
  };

  const disabledClasses = disabled || isLoading 
    ? 'opacity-50 cursor-not-allowed active:scale-100 pointer-events-none' 
    : '';

  const classes = `${baseClasses} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${disabledClasses} ${className}`.trim().replace(/\s+/g, ' ');

  return (
    <button 
      ref={ref}
      className={classes} 
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {!isLoading && leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
      <span className="truncate">{children}</span>
      {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;

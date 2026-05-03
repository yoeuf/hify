import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  isError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ 
  className = '', 
  isError,
  ...props 
}, ref) => {
  return (
    <input
      ref={ref}
      className={`
        w-full h-[var(--h-unit)] px-5 
        bg-[var(--bg-sidebar)] border rounded-[var(--radius-md)]
        text-[14px] text-[var(--text-main)]
        transition-all duration-200 outline-none
        placeholder:text-[var(--text-muted2)]
        focus:bg-[var(--bg-card)] focus:border-[var(--accent-crimson)] focus:ring-4 focus:ring-[var(--primary-soft)]
        ${isError ? 'border-[var(--accent-crimson)] bg-[rgba(228,36,28,0.02)]' : 'border-[var(--border)]'}
        ${className}
      `}
      {...props}
    />
  );
});

Input.displayName = 'Input';

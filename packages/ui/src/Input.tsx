import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ 
  className = '', 
  type = 'text',
  icon: Icon,
  error,
  ...props 
}, ref) => {
  return (
    <div className="relative w-full">
      {Icon && (
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Icon size={18} className="text-[var(--text-muted)] transition-colors peer-focus:text-[var(--primary)]" />
        </div>
      )}
      <input
        type={type}
        className={`peer w-full bg-[var(--surface-hover)] hover:bg-[var(--elevated)] focus:bg-[var(--elevated)] border ${error ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)] focus:ring-1'} text-[var(--text-primary)] rounded-[12px] px-4 py-2.5 transition-all duration-200 outline-none placeholder:text-[var(--text-muted)] ${Icon ? 'pl-10' : ''} disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        ref={ref}
        {...props}
      />
      {error && (
        <p className="mt-1.5 text-xs text-[var(--danger)] font-medium slide-in-bottom">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;

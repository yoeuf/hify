import React from 'react';

interface FormGroupProps {
  label: string;
  children: React.ReactNode;
  className?: string;
  error?: string;
  helperText?: string;
}

export const FormGroup: React.FC<FormGroupProps> = ({ 
  label, 
  children, 
  className = '',
  error,
  helperText
}) => {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-widest px-1">
        {label}
      </label>
      <div className="relative">
        {children}
      </div>
      {error && (
        <span className="text-[11px] font-semibold text-[var(--accent-crimson)] px-1 mt-1 animate-in fade-in slide-in-from-top-1">
          {error}
        </span>
      )}
      {helperText && !error && (
        <span className="text-[11px] text-[var(--text-muted)] px-1 mt-1">
          {helperText}
        </span>
      )}
    </div>
  );
};

import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  label?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className = '', error, label, ...props }, ref) => {
  return (
    <div className={`relative flex flex-col gap-1.5 w-full`}>
      {label && (
        <label className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] ml-1">
          {label}
        </label>
      )}
      <textarea
        className={`peer flex min-h-[100px] w-full rounded-[12px] bg-[var(--surface-hover)] hover:bg-[var(--elevated)] focus:bg-[var(--elevated)] border transition-all duration-200 px-4 py-3 text-sm placeholder:text-[var(--text-muted)] outline-none disabled:cursor-not-allowed disabled:opacity-50 custom-scrollbar resize-y ${
          error 
            ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-1 focus:ring-[var(--danger)]' 
            : 'border-[var(--border)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]'
        } ${className}`}
        ref={ref}
        {...props}
      />
      {error && (
        <p className="mt-1.5 text-xs text-[var(--danger)] font-medium slide-in-bottom ml-1">
          {error}
        </p>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

export default Textarea;

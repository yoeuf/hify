import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps {
  value: string | number;
  onChange: (value: any) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  isError?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
}

export const Select: React.FC<SelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Sélectionner...",
  className = '',
  isError = false,
  disabled = false,
  style
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find(o => o.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current && !containerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = (e: Event) => {
      if (dropdownRef.current?.contains(e.target as Node)) return;
      setIsOpen(false);
    };
    const handleResize = () => setIsOpen(false);

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen]);

  const handleOpen = () => {
    if (disabled) return;
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const dropdownHeight = 260; // Approximate max height
      const showUp = spaceBelow < dropdownHeight && rect.top > dropdownHeight;

      setDropdownStyle({
        position: 'fixed',
        top: showUp ? rect.top - 8 : rect.bottom + 8,
        left: rect.left,
        width: rect.width,
        transform: showUp ? 'translateY(-100%)' : 'none',
        zIndex: 9999,
      });
    }
    setIsOpen(o => !o);
  };

  const dropdownMenu = isOpen && (
    <div
      ref={dropdownRef}
      style={dropdownStyle}
      className="p-2 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="max-h-[240px] overflow-y-auto custom-scrollbar">
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <div
              key={option.value}
              onClick={() => { onChange(option.value); setIsOpen(false); }}
              className={`
                flex items-center justify-between px-5 py-3 rounded-[10px] cursor-pointer text-[13px] transition-all duration-150 whitespace-nowrap leading-tight
                ${isSelected
                  ? 'bg-[var(--primary-soft)] text-[var(--accent-crimson)] font-bold'
                  : 'text-[var(--text-main)] font-bold hover:bg-[var(--bg-elevated)]'}
              `}
            >
              <span>{option.label}</span>
              {isSelected && <Check size={14} className="text-[var(--accent-crimson)]" />}
            </div>
          );
        })}
      </div>
    </div>
  );

  const isCustomHeight = className.split(' ').some(c => c.startsWith('h-'));
  const isCustomText = className.split(' ').some(c => c.startsWith('text-'));
  const isCustomWeight = className.split(' ').some(c => c.startsWith('font-'));
  const isCustomBorder = className.split(' ').some(c => c.startsWith('border-') || c === 'border');
  const isUppercase = className.includes('uppercase');
  const isLowercase = className.includes('lowercase');
  const isCapitalize = className.includes('capitalize');

  const hasBg = !!style?.backgroundColor;

  const triggerClass = [
    'w-full px-5 rounded-[var(--radius-md)] flex items-center cursor-pointer outline-none border transition-all duration-200',
    isCustomHeight ? 'h-full' : 'h-[var(--h-unit)]',
    isOpen 
      ? 'bg-[var(--bg-card)] border-[var(--accent-crimson)] ring-4 ring-[var(--primary-soft)]' 
      : (isError 
          ? 'border-[var(--accent-crimson)] bg-[rgba(228,36,28,0.02)]' 
          : (isCustomBorder 
              ? 'border-inherit' 
              : 'border-[var(--border)] hover:border-[var(--text-muted)]')),
    // Typography defaults if not custom
    isCustomText ? '' : 'text-[14px]',
    isCustomWeight ? '' : 'font-bold',
    isUppercase ? 'uppercase' : '',
    isLowercase ? 'lowercase' : '',
    isCapitalize ? 'capitalize' : '',
  ].filter(Boolean).join(' ');

  const triggerStyle: React.CSSProperties = {
    backgroundColor: isOpen ? 'var(--bg-card)' : (hasBg ? 'inherit' : 'var(--bg-sidebar)'),
    color: style?.color ? 'inherit' : 'var(--text-main)',
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full min-w-[180px] group ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className.includes('h-') ? '' : 'h-[var(--h-unit)]'} ${className}`}
      style={style}
    >
      {/* Trigger */}
      <div
        onClick={handleOpen}
        className={triggerClass}
        style={triggerStyle}
      >
        <span className={`flex-1 text-left ${selectedOption ? (style?.color ? '' : 'text-[var(--text-main)]') : 'text-[var(--text-muted)]'} font-bold leading-none`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className={`absolute right-4 top-1/2 -translate-y-1/2 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--accent-crimson)]' : (style?.color ? '' : 'text-[var(--text-muted)]')}`}>
          <ChevronDown size={16} />
        </div>
      </div>

      {createPortal(dropdownMenu, document.body)}
    </div>
  );
};

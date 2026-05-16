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
      const target = e.target as Node;
      // Only close if scrolling outside the dropdown/container
      if (containerRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
      
      // Update position instead of closing if it's a minor scroll, 
      // or just stay open if it's fixed (portaled)
    };

    const handleResize = () => setIsOpen(false);
    window.addEventListener('resize', handleResize);
    
    return () => {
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

  return (
    <div
      ref={containerRef}
      className={`relative w-full min-w-[180px] group ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}
      style={style}
    >
      {/* Trigger */}
      <div
        onClick={handleOpen}
        className={`
          w-full h-[var(--h-unit)] px-5
          bg-[var(--bg-sidebar)] border rounded-[var(--radius-md)]
          text-[14px] text-[var(--text-main)] font-bold
          flex items-center cursor-pointer
          transition-all duration-200 outline-none
          ${isOpen ? 'bg-[var(--bg-card)] border-[var(--accent-crimson)] ring-4 ring-[var(--primary-soft)]' : 'border-[var(--border)] hover:border-[var(--text-muted)]'}
          ${isError ? 'border-[var(--accent-crimson)] bg-[rgba(228,36,28,0.02)]' : ''}
        `}
      >
        <span className={`flex-1 text-left ${selectedOption ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'} font-bold leading-none`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className={`absolute right-4 top-1/2 -translate-y-1/2 transition-transform duration-200 text-[var(--text-muted)] ${isOpen ? 'rotate-180 text-[var(--accent-crimson)]' : ''}`}>
          <ChevronDown size={16} />
        </div>
      </div>

      {createPortal(dropdownMenu, document.body)}
    </div>
  );
};

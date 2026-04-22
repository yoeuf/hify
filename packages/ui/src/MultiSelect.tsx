import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, X, Check, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Button from './Button';

export interface MultiSelectOption {
  value: string | number;
  label: string;
  subLabel?: string;
}

export interface MultiSelectProps {
  options?: MultiSelectOption[];
  value?: (string | number)[];
  onChange: (value: (string | number)[]) => void;
  placeholder?: string;
  label?: string;
  icon?: LucideIcon;
  className?: string;
}

const MultiSelect: React.FC<MultiSelectProps> = ({
  options = [],
  value = [],
  onChange,
  placeholder = "Sélectionner des éléments...",
  label,
  icon: Icon = Users,
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOptions = useMemo(() => 
    options.filter(opt => value.includes(opt.value)),
  [options, value]);

  const filteredOptions = useMemo(() => {
    if (!search) return options;
    const lowerSearch = search.toLowerCase();
    return options.filter(opt => 
      opt.label.toLowerCase().includes(lowerSearch) ||
      (opt.subLabel && opt.subLabel.toLowerCase().includes(lowerSearch))
    );
  }, [options, search]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropH = 320; 
    const openUp = spaceBelow < dropH && rect.top > dropH;

    setDropdownStyle({
      position: "fixed",
      left: rect.left,
      width: rect.width,
      ...(openUp ? { bottom: window.innerHeight - rect.top + 8 } : { top: rect.bottom + 8 }),
      zIndex: 9999,
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleClose = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node) &&
          dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleClose);
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      document.removeEventListener("mousedown", handleClose);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen]);

  const toggleOption = (optValue: string | number) => {
    const newValue = value.includes(optValue) 
      ? value.filter(v => v !== optValue) 
      : [...value, optValue];
    onChange(newValue);
  };

  const removeSelected = (e: React.MouseEvent, optValue: string | number) => {
    e.stopPropagation();
    onChange(value.filter(v => v !== optValue));
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  const dropdownEl = isOpen ? createPortal(
    <div
      ref={dropdownRef}
      style={dropdownStyle}
      className="bg-[var(--surface)]/95 backdrop-blur-xl border border-[var(--border)] rounded-2xl shadow-[var(--shadow-lg)] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
    >
      <div className="p-3 border-b border-[var(--border)] bg-[var(--surface-hover)] flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input 
            autoFocus
            type="text"
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-4 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] transition-all"
          />
        </div>
      </div>
      <div className="max-h-[260px] overflow-y-auto custom-scrollbar p-2">
        {filteredOptions.length > 0 ? (
          filteredOptions.map((opt) => {
            const isSelected = value.includes(opt.value);
            return (
              <div 
                key={opt.value}
                onClick={() => toggleOption(opt.value)}
                className={`
                  group flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all mb-1 select-none
                  ${isSelected ? 'bg-[var(--primary-soft)] text-[var(--primary)]' : 'hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'}
                `}
              >
                <div className={`w-5 h-5 rounded flex items-center justify-center border transition-all shrink-0 ${
                  isSelected ? 'bg-[var(--primary)] border-[var(--primary)] text-white' : 'border-[var(--border-strong)] group-hover:border-[var(--primary)]/50'
                }`}>
                  {isSelected && <Check size={14} strokeWidth={3} />}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className={`text-sm font-semibold tracking-wide ${!isSelected ? 'group-hover:text-[var(--primary)]' : ''}`}>
                    {opt.label}
                  </span>
                  {opt.subLabel && (
                    <span className="text-[10px] uppercase font-bold opacity-60 mt-0.5 tracking-wider">
                      {opt.subLabel}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-8 text-center text-[var(--text-muted)]">
            <p className="text-sm font-medium">Aucun résultat</p>
          </div>
        )}
      </div>
      {value.length > 0 && (
        <div className="p-3 border-t border-[var(--border)] bg-[var(--surface-hover)] flex justify-between items-center text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider">
          <span>{value.length} Sélectionné(s)</span>
          <Button 
            variant="ghost"
            onClick={clearAll} 
            className="!p-0 !h-auto !text-xs !font-bold hover:!text-[var(--danger)] !transition-colors !uppercase !tracking-wider"
          >
            Tout effacer
          </Button>
        </div>
      )}
    </div>,
    document.body
  ) : null;

  return (
    <div className={`relative flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)] ml-1 flex items-center gap-1.5">
          <Icon size={14} /> {label}
        </label>
      )}

      <div 
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center min-h-[44px] px-3 py-2 bg-[var(--surface-hover)] hover:bg-[var(--elevated)] border rounded-2xl cursor-pointer transition-all duration-200
          ${isOpen ? 'border-[var(--primary)] ring-1 ring-[var(--primary)] bg-[var(--elevated)]' : 'border-[var(--border)]'}
        `}
      >
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {selectedOptions.length > 0 ? (
            selectedOptions.map(opt => (
              <span 
                key={opt.value} 
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 bg-[var(--background)] px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs font-bold shadow-sm"
              >
                <span className="truncate max-w-[120px]">{opt.label}</span>
                <Button 
                  variant="ghost"
                  size="icon"
                  onClick={(e) => removeSelected(e, opt.value)}
                  className="!text-[var(--text-muted)] hover:!text-[var(--danger)] hover:!bg-[var(--danger)]/10 !rounded-full !p-0.5 !transition-all !w-5 !h-5"
                  leftIcon={<X size={12} strokeWidth={3} />}
                />
              </span>
            ))
          ) : (
            <span className="text-sm text-[var(--text-muted)] ml-2">{placeholder}</span>
          )}
        </div>
        
        <div className="flex items-center gap-2 text-[var(--text-muted)] ml-2 shrink-0 border-l border-[var(--border)] pl-2">
          <ChevronDown size={18} className={`transition-transform duration-300 ${isOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} />
        </div>
      </div>
      {dropdownEl}
    </div>
  );
};

export default MultiSelect;

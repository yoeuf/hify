import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X, Check } from "lucide-react";

export interface SelectOption {
  value: string | number;
  label: string;
  subLabel?: string;
}

export interface SelectProps {
  options?: SelectOption[];
  value?: string | number;
  onChange: (value: string | number) => void;
  placeholder?: string;
  label?: string;
  searchable?: boolean;
  className?: string;
  error?: string | boolean;
}

const Select: React.FC<SelectProps> = ({ 
  options = [], 
  value, 
  onChange, 
  placeholder = "Sélectionner...", 
  label,
  searchable = true,
  className = "",
  error = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = useMemo(() => 
    options.find(opt => String(opt.value) === String(value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!search) return options;
    return options.filter(opt => 
      opt.label.toLowerCase().includes(search.toLowerCase()) ||
      opt.subLabel?.toLowerCase().includes(search.toLowerCase())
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
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + 8 }
        : { top: rect.bottom + 8 }),
      zIndex: 9999,
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleClose = (e: MouseEvent) => {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target as Node) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setSearch("");
      }
    };
    const handleScroll = () => { updatePosition(); };

    document.addEventListener("mousedown", handleClose);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      document.removeEventListener("mousedown", handleClose);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen]);

  const handleSelect = (val: string | number) => {
    onChange(val);
    setIsOpen(false);
    setSearch("");
  };

  const dropdownEl = isOpen ? createPortal(
    <div
      ref={dropdownRef}
      style={dropdownStyle}
      className="bg-[var(--surface)]/95 backdrop-blur-xl border border-[var(--border)] rounded-2xl shadow-[var(--shadow-lg)] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
    >
      {searchable && (
        <div className="p-3 border-b border-[var(--border)] bg-[var(--surface-hover)]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input 
              autoFocus
              type="text"
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-10 pl-9 pr-4 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] transition-all"
            />
          </div>
        </div>
      )}
      <div className="max-h-[260px] overflow-y-auto custom-scrollbar p-2">
        {filteredOptions.length > 0 ? (
          filteredOptions.map((opt) => (
            <div 
              key={opt.value}
              onMouseDown={(e) => { e.preventDefault(); handleSelect(opt.value); }}
              className={`
                group flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-all mb-1
                ${String(value) === String(opt.value) 
                  ? 'bg-[var(--primary-soft)] text-[var(--primary)]' 
                  : 'hover:bg-[var(--surface-hover)] text-[var(--text-primary)]'
                }
              `}
            >
              <div className="flex flex-col min-w-0">
                <span className={`text-sm font-semibold tracking-wide ${String(value) === String(opt.value) ? '' : 'group-hover:text-[var(--primary)]'}`}>
                  {opt.label}
                </span>
                {opt.subLabel && (
                  <span className="text-xs uppercase font-medium opacity-60 mt-0.5">
                    {opt.subLabel}
                  </span>
                )}
              </div>
              {String(value) === String(opt.value) && <Check size={16} className="text-[var(--primary)] ml-2 shrink-0" />}
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-[var(--text-muted)]">
            <p className="text-sm font-medium">Aucun résultat trouvé</p>
          </div>
        )}
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div className={`relative flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)] ml-1">
          {label}
        </label>
      )}

      <div 
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center justify-between h-[44px] px-4 bg-[var(--surface-hover)] hover:bg-[var(--elevated)] border rounded-[12px] cursor-pointer transition-all duration-200 select-none
          ${isOpen ? 'border-[var(--primary)] ring-1 ring-[var(--primary)] bg-[var(--elevated)]' : 'border-[var(--border)]'}
          ${error ? 'border-[var(--danger)] ring-1 ring-[var(--danger)]' : ''}
        `}
      >
        <div className="flex flex-col min-w-0 flex-1 justify-center">
          {selectedOption ? (
            <span className="text-sm font-medium text-[var(--text-primary)] truncate">
               {selectedOption?.subLabel ? `${selectedOption.label} - ${selectedOption.subLabel}` : selectedOption.label}
            </span>
          ) : (
            <span className="text-sm text-[var(--text-muted)]">{placeholder}</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-[var(--text-muted)] ml-2 shrink-0">
          {value && (
            <X 
              size={16} 
              className="hover:text-[var(--danger)] transition-colors" 
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
            />
          )}
          <ChevronDown 
            size={18} 
            className={`transition-transform duration-300 ${isOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} 
          />
        </div>
      </div>

      {dropdownEl}
      {error && <p className="text-xs text-[var(--danger)] mt-1 ml-1">{typeof error === 'string' ? error : 'Erreur'}</p>}
    </div>
  );
};

export default Select;

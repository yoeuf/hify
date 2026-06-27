import React, { useState, useRef, useEffect } from 'react';
import { normalize } from '../../utils/normalize';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, Plus } from 'lucide-react';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SearchableSelectProps {
  value: string | number;
  onChange: (value: any) => void;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  isError?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  /** When provided, typing a name with no exact match shows a row to create it. */
  onCreate?: (label: string) => void;
  /** Prefix label for the create row, e.g. "Create". */
  createLabel?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Sélectionner...",
  searchPlaceholder = "Rechercher...",
  className = '',
  isError = false,
  disabled = false,
  style,
  onCreate,
  createLabel = 'Create',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find(o => o.value === value);
  const filtered = !search
    ? options
    : options.filter(o => normalize(o.label).includes(normalize(search)));

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        containerRef.current && !containerRef.current.contains(t) &&
        dropdownRef.current && !dropdownRef.current.contains(t)
      ) close();
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onScroll = (e: Event) => {
      if (dropdownRef.current?.contains(e.target as Node)) return;
      close();
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) requestAnimationFrame(() => searchRef.current?.focus());
  }, [isOpen]);

  function close() { setIsOpen(false); setSearch(''); }

  const handleOpen = () => {
    if (disabled) return;
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const showUp = spaceBelow < 320 && rect.top > 320;
      setDropdownStyle({
        position: 'fixed',
        top: showUp ? rect.top - 8 : rect.bottom + 8,
        left: rect.left,
        minWidth: rect.width,
        transform: showUp ? 'translateY(-100%)' : 'none',
        zIndex: 9999,
      });
    }
    setIsOpen(o => !o);
  };

  const isCustomHeight = className.split(' ').some(c => c.startsWith('h-'));
  const isCustomText   = className.split(' ').some(c => c.startsWith('text-'));
  const isCustomWeight = className.split(' ').some(c => c.startsWith('font-'));
  const isCustomBorder = className.split(' ').some(c => c.startsWith('border-') || c === 'border');

  const triggerClass = [
    'w-full px-5 rounded-[var(--radius-md)] flex items-center cursor-pointer outline-none border transition-all duration-200',
    isCustomHeight ? 'h-full' : 'h-[var(--h-unit)]',
    isOpen
      ? 'bg-[var(--bg-card)] border-[var(--accent-crimson)] ring-4 ring-[var(--primary-soft)]'
      : isError
        ? 'border-[var(--accent-crimson)] bg-[rgba(228,36,28,0.02)]'
        : isCustomBorder
          ? 'border-inherit'
          : 'border-[var(--border)] hover:border-[var(--text-muted)]',
    isCustomText   ? '' : 'text-[14px]',
    isCustomWeight ? '' : 'font-bold',
  ].filter(Boolean).join(' ');

  const triggerStyle: React.CSSProperties = {
    backgroundColor: isOpen ? 'var(--bg-card)' : style?.backgroundColor ? 'inherit' : 'var(--bg-sidebar)',
    color: style?.color ? 'inherit' : 'var(--text-main)',
  };

  const dropdownMenu = isOpen && (
    <div
      ref={dropdownRef}
      style={dropdownStyle}
      className="bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden"
    >
      <div className="p-2 border-b border-[var(--border)]">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            ref={searchRef}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && close()}
            placeholder={searchPlaceholder}
            className="w-full h-9 pl-8 pr-3 text-[13px] font-medium bg-[var(--bg-sidebar)] border border-[var(--border)] rounded-[var(--radius-md)] outline-none focus:border-[var(--accent-crimson)] focus:ring-2 focus:ring-[var(--primary-soft)] transition-all"
          />
        </div>
      </div>

      <div className="max-h-[240px] overflow-y-auto custom-scrollbar p-2">
        {(() => {
          const trimmed = search.trim();
          const canCreate = !!onCreate && !!trimmed &&
            !options.some(o => normalize(o.label) === normalize(trimmed));
          if (!canCreate) return null;
          return (
            <div
              onClick={() => { onCreate!(trimmed); close(); }}
              className="flex items-center gap-2 px-5 py-3 mb-1 rounded-[10px] cursor-pointer text-[13px] font-bold text-[var(--accent-crimson)] bg-[var(--primary-soft)] hover:brightness-95 transition-all whitespace-nowrap leading-tight"
            >
              <Plus size={14} className="shrink-0" />
              <span className="truncate">{createLabel} «&nbsp;{trimmed}&nbsp;»</span>
            </div>
          );
        })()}
        {filtered.length === 0 && !(onCreate && search.trim()) ? (
          <div className="px-5 py-4 text-[13px] text-[var(--text-muted)] text-center italic">
            Aucun résultat
          </div>
        ) : filtered.map(option => {
          const isSelected = option.value === value;
          return (
            <div
              key={option.value}
              onClick={() => { onChange(option.value); close(); }}
              className={`
                flex items-center justify-between gap-4 px-5 py-3 rounded-[10px] cursor-pointer
                text-[13px] transition-all duration-150 whitespace-nowrap leading-tight
                ${isSelected
                  ? 'bg-[var(--primary-soft)] text-[var(--accent-crimson)] font-bold'
                  : 'text-[var(--text-main)] font-bold hover:bg-[var(--bg-elevated)]'}
              `}
            >
              <span>{option.label}</span>
              {isSelected && <Check size={14} className="text-[var(--accent-crimson)] shrink-0" />}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full min-w-[180px] ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className.includes('h-') ? '' : 'h-[var(--h-unit)]'} ${className}`}
      style={style}
    >
      <div onClick={handleOpen} className={triggerClass} style={triggerStyle}>
        <span className={`flex-1 text-left font-bold leading-none truncate ${selectedOption ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className={`absolute right-4 top-1/2 -translate-y-1/2 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--accent-crimson)]' : 'text-[var(--text-muted)]'}`}>
          <ChevronDown size={16} />
        </div>
      </div>
      {createPortal(dropdownMenu, document.body)}
    </div>
  );
};

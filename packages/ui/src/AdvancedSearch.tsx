import React, { useState } from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import Button from './Button';

export interface AdvancedSearchProps {
  placeholder?: string;
  onSearch?: (query: string) => void;
  onFilterClick?: () => void;
}

const AdvancedSearch: React.FC<AdvancedSearchProps> = ({ 
  placeholder = "Rechercher...", 
  onSearch, 
  onFilterClick 
}) => {
  const [query, setQuery] = useState("");

  const handleClear = () => {
    setQuery("");
    if (onSearch) onSearch("");
  };

  return (
    <div className="flex items-center gap-3 w-full">
      <div className="relative flex-1 group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--primary)] transition-colors" size={18} />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (onSearch) onSearch(e.target.value);
          }}
          placeholder={placeholder}
          className="w-full pl-11 pr-10 py-3 bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 rounded-2xl text-sm font-medium transition-all outline-none"
        />
        {query && (
          <Button 
            variant="ghost"
            size="icon"
            onClick={handleClear}
            className="!absolute !right-4 !top-1/2 !-translate-y-1/2 !text-[var(--text-muted)] hover:!text-[var(--danger)] !transition-colors !w-6 !h-6 !p-0"
            leftIcon={<X size={16} />}
          />
        )}
      </div>
      <Button 
        variant="secondary"
        size="icon"
        onClick={onFilterClick}
        className="!flex !items-center !justify-center !shrink-0 !w-12 !h-12 !bg-[var(--surface)] hover:!bg-[var(--surface-hover)] !border !border-[var(--border)] hover:!border-[var(--primary)] !text-[var(--text-muted)] hover:!text-[var(--primary)] !rounded-full !transition-all active:!scale-95 !shadow-sm"
        leftIcon={<SlidersHorizontal size={18} />}
      />
    </div>
  );
};

export default AdvancedSearch;

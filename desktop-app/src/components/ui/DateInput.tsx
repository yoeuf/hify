import React, { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Text } from "./Typography";

interface DateInputProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  className?: string;
}

export const DateInput: React.FC<DateInputProps> = ({ value, onChange, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse current value
  const date = value ? new Date(value) : new Date();
  const [viewDate, setViewDate] = useState(new Date(date));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const handleDateSelect = (day: number) => {
    const selected = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const yyyy = selected.getFullYear();
    const mm = String(selected.getMonth() + 1).padStart(2, '0');
    const dd = String(selected.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const days = [];
  const totalDays = daysInMonth(viewDate.getFullYear(), viewDate.getMonth());
  const offset = firstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());

  for (let i = 0; i < offset; i++) days.push(null);
  for (let i = 1; i <= totalDays; i++) days.push(i);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-3 px-6 h-[40px] rounded-[var(--radius-main)] border border-[var(--border)] bg-white/60 backdrop-blur-sm cursor-pointer transition-all duration-300 overflow-hidden
          ${isOpen ? "border-[var(--accent-crimson)] shadow-lg shadow-[var(--accent-crimson)]/5" : "hover:border-black/20"}
        `}
      >
        <CalendarIcon size={16} className={value ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"} />
        <Text weight={700} className={`text-sm flex-1 ${!value ? "text-[var(--text-muted)] opacity-50" : "text-[var(--text-main)]"}`}>
          {value || "Select Date…"}
        </Text>
        {value && (
          <X 
            size={14} 
            className="text-[var(--text-muted)] hover:text-[var(--accent-crimson)] transition-colors" 
            onClick={(e) => { e.stopPropagation(); onChange(""); }}
          />
        )}
      </div>

      {isOpen && (
        <div className="absolute top-[calc(100%+8px)] left-0 z-[1000] w-[320px] bg-white border border-[var(--border)] rounded-[24px] p-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center justify-between mb-4 px-2">
            <Text weight={900} className="uppercase tracking-widest text-[11px]">
              {months[viewDate.getMonth()]} {viewDate.getFullYear()}
            </Text>
            <div className="flex gap-1">
              <button onClick={handlePrevMonth} className="p-2 hover:bg-black/5 rounded-xl transition-colors"><ChevronLeft size={16} /></button>
              <button onClick={handleNextMonth} className="p-2 hover:bg-black/5 rounded-xl transition-colors"><ChevronRight size={16} /></button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
              <div key={d} className="text-center">
                <Text variant="small" weight={900} className="opacity-55 text-[9px]">{d}</Text>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((d, i) => (
              <div key={i} className="aspect-square flex items-center justify-center">
                {d && (
                  <button
                    onClick={() => handleDateSelect(d)}
                    className={`
                      w-full h-full rounded-xl text-xs font-bold transition-all
                      ${value === `${viewDate.getFullYear()}-${String(viewDate.getMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}` 
                        ? "bg-[var(--accent-crimson)] text-white shadow-lg shadow-[var(--accent-crimson)]/20" 
                        : "hover:bg-black/5 text-[var(--text-main)]"}
                    `}
                  >
                    {d}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

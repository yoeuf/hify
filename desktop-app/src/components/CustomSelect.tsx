import React from "react";
import { ChevronDown } from "lucide-react";

interface Option {
  value: string | number;
  label: string;
}

interface CustomSelectProps {
  value: string | number;
  onChange: (value: any) => void;
  options: Option[];
  width?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({ 
  value, 
  onChange, 
  options, 
  width = "w-[200px]" 
}) => {
  const pixelWidth = width.includes('[') ? width.match(/\[(.*?)\]/)?.[1] : 'auto';

  return (
    <div className={`relative inline-block ${width}`} style={{ minWidth: pixelWidth }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full bg-transparent border-none rounded-lg h-[38px] pl-3 pr-8 text-[13px] font-medium cursor-pointer transition-all hover:bg-[rgba(20,18,16,0.04)] focus:outline-none"
        style={{
          fontFamily: "'Inter', sans-serif",
          color: '#18160f',
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
        <ChevronDown size={14} className="text-[#18160f] opacity-40" strokeWidth={2} />
      </div>
    </div>
  );
};

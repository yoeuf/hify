import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface KPICardProps {
  title: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: number;
  trendLabel?: string;
  color?: string;
}

const KPICard: React.FC<KPICardProps> = ({ 
  title, 
  value, 
  icon: Icon, 
  trend = 0,
  trendLabel = "vs mois précédent",
  color = "var(--primary)"
}) => {
  const isPositive = trend > 0;
  const isNegative = trend < 0;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
      <div 
        className="absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-500 pointer-events-none"
        style={{ backgroundColor: color }}
      />
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <h4 className="text-xs font-black uppercase tracking-widest text-[var(--text-muted)] mb-1">{title}</h4>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-serif font-black tracking-tight text-[var(--text-primary)]">{value}</span>
          </div>
        </div>
        {Icon && (
          <div 
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-inner"
            style={{ backgroundColor: `${color}15`, color: color }}
          >
            <Icon size={24} strokeWidth={2.5} />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 relative z-10">
        <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg ${
          isPositive ? "bg-emerald-500/10 text-emerald-600" : 
          isNegative ? "bg-red-500/10 text-red-600" : 
          "bg-[var(--text-muted)]/10 text-[var(--text-muted)]"
        }`}>
          {isPositive ? <TrendingUp size={12} strokeWidth={3} /> : 
           isNegative ? <TrendingDown size={12} strokeWidth={3} /> : 
           <Minus size={12} strokeWidth={3} />}
          <span>{Math.abs(trend)}%</span>
        </div>
        <span className="text-xs font-medium text-[var(--text-muted)] opacity-80">{trendLabel}</span>
      </div>
    </div>
  );
};

export default KPICard;

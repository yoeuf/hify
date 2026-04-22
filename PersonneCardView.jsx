import { useState, useMemo, memo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Filter, RotateCcw, Users, GraduationCap, ArrowRight } from "lucide-react";
import { Button } from "@hify/ui";

/* ── Grade config: accent color + subtle card bg tint ─────────────────── */
const GRADE_CONFIG = {
  C: {
    label: "C",
    cardBg:   "bg-blue-50/60 dark:bg-blue-500/5",
    borderHover: "hover:border-blue-400 dark:hover:border-blue-500/30",
    shadowHover: "hover:shadow-blue-100 dark:hover:shadow-blue-500/10",
    badge:    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
    avatar:   "bg-blue-100 text-blue-600 group-hover:bg-blue-500 group-hover:text-white dark:bg-blue-500/10 dark:text-blue-400 dark:group-hover:bg-blue-600",
    dot:      "bg-blue-400 dark:bg-blue-500",
    stripe:   "from-blue-400/30 via-blue-200/10 dark:from-blue-500/20 dark:via-blue-500/5 to-transparent",
    nameHover:"group-hover:text-blue-600 dark:group-hover:text-blue-400",
  },
  M: {
    label: "M",
    cardBg:   "bg-emerald-50/60 dark:bg-emerald-500/5",
    borderHover: "hover:border-emerald-400 dark:hover:border-emerald-500/30",
    shadowHover: "hover:shadow-emerald-100 dark:hover:shadow-emerald-500/10",
    badge:    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
    avatar:   "bg-emerald-100 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white dark:bg-emerald-500/10 dark:text-emerald-400 dark:group-hover:bg-emerald-600",
    dot:      "bg-emerald-400 dark:bg-emerald-500",
    stripe:   "from-emerald-400/30 via-emerald-200/10 dark:from-emerald-500/20 dark:via-emerald-500/5 to-transparent",
    nameHover:"group-hover:text-emerald-600 dark:group-hover:text-emerald-400",
  },
  E: {
    label: "E",
    cardBg:   "bg-amber-50/60 dark:bg-amber-500/5",
    borderHover: "hover:border-amber-400 dark:hover:border-amber-500/30",
    shadowHover: "hover:shadow-amber-100 dark:hover:shadow-amber-500/10",
    badge:    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
    avatar:   "bg-amber-100 text-amber-600 group-hover:bg-amber-500 group-hover:text-white dark:bg-amber-500/10 dark:text-amber-400 dark:group-hover:bg-amber-600",
    dot:      "bg-amber-400 dark:bg-amber-500",
    stripe:   "from-amber-400/30 via-amber-200/10 dark:from-amber-500/20 dark:via-amber-500/5 to-transparent",
    nameHover:"group-hover:text-amber-600 dark:group-hover:text-amber-400",
  },
  DEFAULT: {
    label: "-",
    cardBg:   "bg-surface",
    borderHover: "hover:border-primary",
    shadowHover: "hover:shadow-primary/10",
    badge:    "bg-primary/10 text-primary border-primary/20",
    avatar:   "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white",
    dot:      "bg-gray-300",
    stripe:   "from-primary/20 via-primary/5 to-transparent",
    nameHover:"group-hover:text-primary",
  },
};

const getGradeCfg = (grade) => GRADE_CONFIG[grade] ?? GRADE_CONFIG.DEFAULT;

/* ── Sub-component for individual card memoization ────────────────────── */
const PersonneCard = memo(({ p, onClick }) => {
  const cfg = p.displayCfg;
  
  return (
    <div
      onClick={() => onClick(p.id)}
      className={`
        group relative flex flex-col h-full overflow-hidden cursor-pointer
        rounded-2xl border border-border
        ${cfg.cardBg} ${cfg.borderHover}
        hover:shadow-xl ${cfg.shadowHover}
        transition-[border-color,box-shadow,background-color] duration-300
        transform-gpu will-change-[transform,box-shadow]
      `}
    >
      {/* Diagonal colour stripe in top-left corner */}
      <div
        className={`
          absolute -top-6 -left-6 w-28 h-28 rounded-full blur-2xl opacity-40
          bg-linear-to-br ${cfg.stripe}
          pointer-events-none
        `}
      />

      {/* ── Top badge row: Grade + (optional) ATE ─────────────── */}
      <div className="absolute top-0 right-0 flex items-stretch z-10">
        {p.ate && (
          <span className="px-2.5 py-1 bg-accent/15 text-accent text-[9px] font-black uppercase tracking-widest border-b border-l border-accent/20 rounded-bl-xl">
            ATE
          </span>
        )}
        {p.grade && (
          <span className={`
            px-3 py-1 text-[9px] font-black uppercase tracking-widest
            border-b border-l border-border/30
            ${p.ate ? "rounded-none" : "rounded-bl-xl"}
            ${cfg.badge}
          `}>
            {p.grade}
          </span>
        )}
      </div>

      {/* ── Card body ─────────────────────────────────────────── */}
      <div className="p-5 flex flex-col h-full">
        {/* Avatar + name */}
        <div className="flex items-center gap-4 mb-4 mt-1">
          <div className={`
            w-12 h-12 rounded-full flex items-center justify-center
            shadow-inner transition-all duration-300
            ${cfg.avatar}
          `}>
            <Users size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className={`
              font-serif text-base font-black text-text-primary leading-none mb-1 truncate
              transition-colors ${cfg.nameHover}
            `}>
              {p.name}
            </h4>
            <div className="text-[9px] uppercase font-black text-text-muted opacity-60 tracking-widest">
              {p.speciality || "Agent"}
            </div>
          </div>
        </div>

        {/* Meta rows */}
        <div className="space-y-0 mb-5">
          <div className="flex items-center justify-between py-2 border-b border-border/20">
            <span className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Direction</span>
            <span className="text-[10px] font-bold text-text-primary truncate max-w-[130px] text-right">
              {p.computedSdName}
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-[10px] text-text-muted font-bold uppercase tracking-widest flex items-center gap-1">
              <GraduationCap size={10} /> Formations
            </span>
            <span className="text-[10px] font-black text-text-primary">
              {p.computedHistCount} Stages
            </span>
          </div>
        </div>

        {/* CTA row */}
        <div className="mt-auto flex justify-end">
          <div className={`
            flex items-center gap-1 text-[9px] font-black uppercase tracking-widest
            opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-1 group-hover:translate-x-0
            ${cfg.nameHover}
          `}>
            Voir Profil <ArrowRight size={10} />
          </div>
        </div>
      </div>
    </div>
  );
});

/* ── Main Component ────────────────────────────────────────────────────── */
export const PersonneCardView = ({ data, sousDirections, formations, historiques, onRefresh }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [ateFilter, setAteFilter] = useState(false);

  const enrichedData = useMemo(() => {
    // Build lookups once
    const sdMap = new Map(sousDirections.map(sd => [Number(sd.id), sd.name]));
    const formMap = new Map(formations.map(f => [Number(f.id), f.nature_specialite]));
    
    const histCounts = new Map();
    const persFormStrings = new Map();
    
    historiques.forEach(h => {
      const pid = Number(h.persone_id);
      histCounts.set(pid, (histCounts.get(pid) || 0) + 1);
      
      const fName = formMap.get(Number(h.formation_id)) || "";
      if (fName) {
        const current = persFormStrings.get(pid) || "";
        persFormStrings.set(pid, current + " " + fName);
      }
    });

    const term = searchTerm.toLowerCase();

    return data
      .map(p => {
        const sdName = sdMap.get(Number(p.sous_direction_id)) || "Non affecté";
        const formStr = persFormStrings.get(Number(p.id)) || "";
        const searchStr = `${p.name} ${sdName} ${formStr}`.toLowerCase();
        
        const matchSearch = !term || searchStr.includes(term);
        const matchGrade  = gradeFilter === "ALL" || p.grade === gradeFilter;
        const matchAte    = !ateFilter || p.ate === true;

        if (matchSearch && matchGrade && matchAte) {
          return {
            ...p,
            displayCfg: getGradeCfg(p.grade),
            computedSdName: sdName,
            computedHistCount: histCounts.get(Number(p.id)) || 0
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [data, searchTerm, gradeFilter, ateFilter, sousDirections, formations, historiques]);

  const pillCls = (g) =>
    gradeFilter === g
      ? "bg-primary text-white shadow-md shadow-primary/20 scale-105"
      : "text-text-muted hover:bg-surface/50";

  return (
    <div className="space-y-6">
      {/* ── Toolbar ──────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-4 bg-surface/50 p-4 rounded-2xl border border-white/40 shadow-sm">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-text-muted" size={16} />
          <input
            type="text"
            className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-all shadow-sm"
            placeholder="Rechercher par nom, direction ou formation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <Filter size={14} className="text-text-muted opacity-60" />
          <div className="flex bg-elevated p-1 rounded-xl border border-border/50 shadow-inner gap-0.5">
            {["ALL", "C", "M", "E"].map((g) => (
              <Button
                key={g}
                variant={gradeFilter === g ? "primary" : "ghost"}
                size="sm"
                onClick={() => setGradeFilter(g)}
                className={`!px-3 !py-1.5 !rounded-lg !text-[10px] !font-black !uppercase !tracking-widest transition-all ${gradeFilter === g ? "shadow-md shadow-primary/20 scale-105" : "text-text-muted"}`}
              >
                {g === "ALL" ? "Tous" : g}
              </Button>
            ))}
          </div>
        </div>

        <Button
          variant={ateFilter ? "primary" : "secondary"}
          size="sm"
          onClick={() => setAteFilter(a => !a)}
          className={`!px-3 !py-1.5 !rounded-lg !text-[10px] !font-black !uppercase !tracking-widest transition-all ${
            ateFilter
              ? "!bg-accent !border-accent shadow-md shadow-accent/20"
              : "!bg-elevated text-text-muted border-border/50 hover:border-accent/40 hover:text-accent"
          }`}
        >
          ATE
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          className="ml-auto !text-[10px] !font-bold !uppercase !tracking-wider text-primary hover:text-text-secondary"
          leftIcon={<RotateCcw size={12} strokeWidth={2.5} />}
        >
          Rafraîchir
        </Button>
      </div>

      {/* ── Cards grid ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {enrichedData.map(p => (
          <PersonneCard 
            key={p.id} 
            p={p} 
            onClick={(id) => navigate(`/personne/${id}`)} 
          />
        ))}
      </div>

      {/* ── Empty state ───────────────────────────────────────────────── */}
      {enrichedData.length === 0 && (
        <div className="p-20 text-center bg-surface/40 rounded-3xl border border-dashed border-border flex flex-col items-center">
          <Users size={40} className="text-text-muted opacity-20 mb-4" />
          <div className="text-text-muted font-bold tracking-tight">Aucun agent trouvé avec ces critères</div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setSearchTerm(""); setGradeFilter("ALL"); }}
            className="mt-4 !text-[10px] !font-black !uppercase !tracking-widest text-primary"
          >
            Réinitialiser les filtres
          </Button>
        </div>
      )}
    </div>
  );
};
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, RotateCcw, Building2, Users, GraduationCap } from "lucide-react";
import { Button } from "@hify/ui";

export const SousDirectionCardView = ({ data, personnes, formations, activeAnneeId, annees = [], onRefresh }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = useMemo(() => {
    return data.filter(sd => 
      !searchTerm || sd.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const activeYearLabel = useMemo(() => {
    return annees.find(y => String(y.id) === String(activeAnneeId))?.annee || "N/A";
  }, [annees, activeAnneeId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 bg-surface/50 p-4 rounded-2xl border border-white/40 shadow-sm">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-text-muted" size={16} />
          <input
            type="text"
            className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-all shadow-sm"
            placeholder="Rechercher une unité..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-xl">
           <span className="text-[10px] font-black uppercase text-primary tracking-widest">Exercice {activeYearLabel}</span>
        </div>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(sd => {
          const memberCount = personnes.filter(p => Number(p.sous_direction_id) === Number(sd.id)).length;
          
          // Check f.instances for this specific SD and the active year ID
          const formationCount = formations.filter(f => 
            f.instances?.some(inst => 
              Number(inst.sous_direction_id) === Number(sd.id) && 
              Number(inst.annee_id) === Number(activeAnneeId)
            )
          ).length;

          return (
            <div 
              key={sd.id} 
              onClick={() => navigate(`/direction/${sd.id}`)}
              className="group bg-surface rounded-2xl border border-border p-6 hover:border-primary hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer relative overflow-hidden flex flex-col"
            >
              <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary mb-4 group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all duration-500">
                <Building2 size={24} />
              </div>
              
              <h3 className="font-serif text-xl font-black text-text-primary group-hover:text-primary transition-colors leading-tight mb-6 line-clamp-2 min-h-14">
                {sd.name}
              </h3>

              <div className="grid grid-cols-2 gap-4 mt-auto pt-6 border-t border-border/40">
                <div>
                  <div className="text-[9px] uppercase font-black text-text-muted tracking-widest mb-1 opacity-60 flex items-center gap-1">
                    <Users size={10} /> Personnel
                  </div>
                  <div className="text-lg font-black text-text-primary">{memberCount} <span className="text-[10px] opacity-40 font-bold uppercase tracking-tighter">Agents</span></div>
                </div>
                <div>
                  <div className="text-[9px] uppercase font-black text-text-muted tracking-widest mb-1 opacity-60 flex items-center gap-1">
                    <GraduationCap size={10} /> Formations
                  </div>
                  <div className="text-lg font-black text-text-primary">{formationCount} <span className="text-[10px] opacity-40 font-bold uppercase tracking-tighter">Stages</span></div>
                  <div className="text-[8px] font-black uppercase text-primary/40 mt-0.5">Session {activeYearLabel}</div>
                </div>
              </div>

              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  →
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="p-20 text-center bg-surface/40 rounded-3xl border border-dashed border-border flex flex-col items-center">
          <Search size={40} className="text-text-muted opacity-20 mb-4" />
          <div className="text-text-muted font-bold tracking-tight">Aucune direction trouvée</div>
          <Button 
            variant="ghost"
            size="sm"
            onClick={() => setSearchTerm("")}
            className="mt-4 !text-[10px] !font-black !uppercase !tracking-widest text-primary"
          >
            Effacer la recherche
          </Button>
        </div>
      )}
    </div>
  );
};

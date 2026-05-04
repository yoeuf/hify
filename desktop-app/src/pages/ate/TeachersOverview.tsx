import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Users,
  Mail,
  Phone,
  LayoutGrid,
  List,
  UserCheck,
  X,
  ChevronRight,
  Activity,
  Download,
  Upload
} from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import TeachersImporter from "../../components/importers/TeachersImporter";

// ─── Deterministic Color Logic ───────────────────────────────────────────────
import { useTranslation } from "l_i18n";

// ─── Deterministic Color Logic ───────────────────────────────────────────────
const getTeacherTheme = (name: string) => {
  const hues = [345, 200, 160, 45, 280, 25, 120, 220]; // Crimson, Blue, Emerald, Amber, Purple, Orange, Green, Indigo
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const hue = hues[hash % hues.length];
  return {
    color: `oklch(65% 0.25 ${hue})`,
    theme: { L: 0.98, C: 0.01, H: hue }
  };
};

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ATETeachers() {
  const { t } = useTranslation("ate");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "INTERNAL" | "EXTERNAL">("ALL");
  const [activeOnly, setActiveOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [showImport, setShowImport] = useState(false);

  const { data: teachers = [], isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: api.teachers.list,
  });

  const filtered = useMemo(() => {
    return teachers.filter(t => {
      const matchesSearch =
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.email?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "EXTERNAL" && t.is_external) ||
        (typeFilter === "INTERNAL" && !t.is_external);
      const matchesActive = !activeOnly || t.is_active;
      return matchesSearch && matchesType && matchesActive;
    });
  }, [teachers, searchTerm, typeFilter, activeOnly]);

  if (isLoading) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-6">
        <Activity className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
        <Text weight={700} className="text-[10px] uppercase tracking-[0.3em] opacity-40">{t("actions.loadingDirectory")}</Text>
      </div>
    );
  }

  const externalCount = teachers.filter(t => t.is_external).length;
  const activeCount = teachers.filter(t => t.is_active).length;

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Cinematic Header === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              {t("directoryTitle").split(" ")[0]} <span className="text-[var(--accent-crimson)]">{t("directorySubtitle")}</span>
            </Heading>
          </div>
          
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <StatTile label={t("stats.total")} value={teachers.length} />
            <StatTile label={t("stats.external")} value={externalCount} />
            <StatTile label={t("stats.active")} value={activeCount} />
          </div>
        </header>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-hidden flex flex-col gap-8">
          
          {/* Action Toolbar */}
          <div className="flex items-center gap-4 py-3 sticky top-0 z-50 bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] p-3 pr-5 shadow-2xl shadow-black/5">
            <div className="relative flex-1 group">
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-black/20 group-focus-within:text-[var(--accent-crimson)] transition-colors" />
              <Input 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                placeholder={t("filters.searchInstructors")} 
                className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-black/20"
              />
              {searchTerm && <button onClick={() => setSearchTerm("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-black/20 hover:text-black transition-colors"><X size={18} /></button>}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["ALL", "INTERNAL", "EXTERNAL"] as const).map(f => (
                <Button
                  key={f}
                  variant={typeFilter === f ? "primary" : "ghost"}
                  onClick={() => setTypeFilter(f)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${typeFilter === f ? "bg-white !text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "!text-black/30 hover:!text-black"}`}
                >
                  {f === "ALL" ? t("filters.all") : f === "INTERNAL" ? t("status.internal") : t("status.external")}
                </Button>
              ))}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <Button
              variant={activeOnly ? "primary" : "ghost"}
              onClick={() => setActiveOnly(a => !a)}
              className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 border ${activeOnly ? "bg-[var(--color-ok)]/10 !text-[var(--color-ok)] border-[var(--color-ok)]/20 shadow-lg shadow-[var(--color-ok)]/5" : "!text-black/30 border-transparent hover:!text-black"}`}
            >
              {t("filters.activeOnly")}
            </Button>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["table", "cards"] as const).map(mode => (
                <Button
                  key={mode}
                  variant={viewMode === mode ? "primary" : "ghost"}
                  onClick={() => setViewMode(mode)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white !text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "!text-black/30 hover:!text-black"}`}
                >
                  {mode === "table" ? <List size={18} /> : <LayoutGrid size={18} />}
                </Button>
              ))}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <Button 
              variant="ghost"
              onClick={() => setShowImport(true)}
              className="group flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all hover:bg-black/[0.02]"
            >
              <div className="w-8 h-8 rounded-lg bg-black/5 flex items-center justify-center text-black/40 group-hover:text-[var(--accent-crimson)] group-hover:bg-[var(--accent-crimson)]/5 transition-all">
                <Upload size={14} />
              </div>
              <Text weight={700} className="text-[9px] font-mono uppercase tracking-[0.2em] text-black/40 group-hover:text-black transition-colors">
                {t("actions.import")}
              </Text>
            </Button>
          </div>

          {/* Importer Modal State */}
          {showImport && (
            <div className="fixed inset-0 z-[4000] flex items-center justify-center p-8">
              <div onClick={() => setShowImport(false)} className="absolute inset-0 bg-black/60 backdrop-blur-xl" />
              <div className="relative w-[800px] bg-white rounded-[40px] shadow-2xl p-10 overflow-hidden animate-in zoom-in-95 duration-500">
                <div className="flex justify-between items-center mb-8">
                  <Heading level={2}>{t("actions.import").split(" ")[0]} <span className="text-[var(--accent-crimson)]">{t("actions.importInstructors").split(" ")[1]}</span></Heading>
                  <Button variant="ghost" onClick={() => setShowImport(false)} className="text-black/20 hover:text-black transition-colors"><X size={24} /></Button>
                </div>
                <TeachersImporter onComplete={() => { queryClient.invalidateQueries({ queryKey: ["teachers"] }); setShowImport(false); }} />
              </div>
            </div>
          )}

          {/* Directory Content */}
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-20">
            {filtered.length === 0 ? (
              <div className="py-40 text-center animate-in fade-in zoom-in-95 duration-700">
                <Users size={64} className="text-black/5 mx-auto mb-6" />
                <Heading level={2} className="opacity-40 italic">{t("labels.noMatches")}</Heading>
              </div>
            ) : (
              <div className={viewMode === "table" ? "flex flex-col gap-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
                {filtered.map((t, idx) => (
                  viewMode === "table" 
                    ? <TeacherRow key={t.id} index={idx} teacher={t} onClick={() => t.id && navigate(`/ate/teachers/${t.id}`)} />
                    : <TeacherCard key={t.id} index={idx} teacher={t} onClick={() => t.id && navigate(`/ate/teachers/${t.id}`)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </Stack>
    </PageWrapper>
  );
}

// ─── Internal Components ───────────────────────────────────────────────────────

function StatTile({ label, value, color = "text-[var(--text-main)]" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="text-center px-6">
      <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
      <div className={`font-serif text-5xl leading-none tracking-tighter ${color}`}>{value}</div>
    </div>
  );
}

interface TeacherProps { index: number; teacher: any; onClick: () => void; }

const TeacherRow: React.FC<TeacherProps> = ({ index, teacher: t, onClick }) => {
  const { t: trans } = useTranslation("ate");
  const { color, theme } = getTeacherTheme(t.name);
  return (
    <Row height={100} onClick={onClick} theme={theme} config={{ iridescence: 0.1, glow: 0.6 }}>
      <div className="flex items-center gap-8 px-10 h-full">
        <div className="w-12 h-12 rounded-[20px] shrink-0 bg-white shadow-xl flex items-center justify-center text-lg font-bold" style={{ color }}>
          {t.name.charAt(0)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <Text weight={700} className="text-[10px] opacity-30 tracking-widest uppercase font-mono">ID-{t.id}</Text>
            <Badge variant="outline" className={`text-[7px] uppercase font-black px-2 py-0 border-current`} style={{ color }}>
              {t.is_external ? trans("status.externalPartner") : trans("status.internalStaff")}
            </Badge>
          </div>
          <Heading level={3} className="truncate">{t.name}</Heading>
        </div>

        <div className="flex gap-16 items-center shrink-0">
          <div className="flex items-center gap-3">
            <Mail size={16} className="opacity-20" />
            <Text weight={700} className="text-sm opacity-60 truncate max-w-[200px]">{t.email || "—"}</Text>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={16} className="opacity-20" />
            <Text weight={700} className="text-sm opacity-60 font-mono">{t.phone || "—"}</Text>
          </div>
          <div className="min-w-[80px] text-right">
             <Text weight={700} className={`text-[10px] uppercase tracking-widest ${t.is_active ? "text-[var(--color-ok)]" : "opacity-30"}`}>
               {t.is_active ? trans("stats.active") : trans("stats.inactive")}
             </Text>
          </div>
        </div>

        <ChevronRight size={18} className="opacity-20 ml-4" />
      </div>
    </Row>
  );
};

const TeacherCard: React.FC<TeacherProps> = ({ index, teacher: t, onClick }) => {
  const { t: trans } = useTranslation("ate");
  const { color, theme } = getTeacherTheme(t.name);
  return (
    <Card width="100%" height={260} theme={theme} config={{ lift: 12, glow: 0.8, iridescence: 0.2 }} onClick={onClick}>
      <div className="flex flex-col h-full p-8">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-12 h-12 rounded-2xl shrink-0 bg-white shadow-lg flex items-center justify-center text-xl font-bold" style={{ color }}>
            {t.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Text weight={700} className="text-[10px] opacity-30 tracking-widest uppercase font-mono">ID-{t.id}</Text>
              <div className={`w-1.5 h-1.5 rounded-full ${t.is_active ? "bg-[var(--color-ok)]" : "bg-black/20"}`} />
            </div>
            <Heading level={4} className="line-clamp-2 leading-tight">{t.name}</Heading>
          </div>
        </div>

        <Stack gap={12} className="mb-6 border-t border-black/[0.04] pt-6">
          <div className="flex items-center gap-3">
            <Mail size={14} className="opacity-20" />
            <Text weight={700} className="text-xs opacity-60 truncate">{t.email || trans("labels.contactInfoNone")}</Text>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={14} className="opacity-20" />
            <Text weight={700} className="text-xs opacity-60 font-mono">{t.phone || trans("labels.contactInfoNone")}</Text>
          </div>
        </Stack>

        <div className="mt-auto flex justify-between items-center">
           <Badge variant="outline" className="text-[8px] uppercase font-black px-3 py-1 border-current" style={{ color }}>
              {t.is_external ? trans("status.external") : trans("status.internal")}
           </Badge>
           <ChevronRight size={16} className="opacity-20" />
        </div>
      </div>
    </Card>
  );
};

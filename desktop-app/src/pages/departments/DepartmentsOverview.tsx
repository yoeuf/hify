import React, { useState, useMemo } from "react";
import { 
  Building2,
  Search, 
  Activity,
  LayoutGrid,
  List,
  ChevronRight,
  X,
  Users,
  GraduationCap
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "l_i18n";
import { api } from "../../lib/api";
import { useCustomDepartments } from "../../lib/departments";
import AddDepartmentDialog from "../../components/features/AddDepartmentDialog";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import { Heading, Text } from "../../components/ui/Typography";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import DepartmentDetailPanel from "./DepartmentDetail";

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

// ─── Deterministic Color Logic ───────────────────────────────────────────────
const getDeptColor = (name: string) => {
  const hues = [345, 200, 160, 45, 280, 25, 120, 220]; // Crimson, Blue, Emerald, Amber, Purple, Orange, Green, Indigo
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const hue = hues[Math.abs(hash) % hues.length];
  return {
    color: `oklch(65% 0.25 ${hue})`,
    theme: { L: 0.98, C: 0.01, H: hue }
  };
};

// ─── Cinematic Stat Tile ─────────────────────────────────────────────────────
const StatTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="text-center px-6">
    <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
    <div className="font-serif text-5xl text-[var(--text-main)] leading-none tracking-tighter">{value}</div>
  </div>
);

const DepartmentsOverview: React.FC = () => {
  const { t } = useTranslation("departments");
  const customDepts = useCustomDepartments();
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [viewMode, setViewMode] = useState<"row" | "card">("row");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: apiDepts = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  const { data: years = [] } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const activeYear = useMemo(() => {
    return years.find(y => y.value === new Date().getFullYear()) || years[0];
  }, [years]);

  const allDepts = useMemo(() => {
    const apiDeptsWrapped = apiDepts.map(d => ({ ...d, isApi: true }));
    const customDeptsWrapped = customDepts.map(d => ({ ...d, isApi: false }));
    return [...apiDeptsWrapped, ...customDeptsWrapped];
  }, [apiDepts, customDepts]);

  const stats = useMemo(() => {
    const map = new Map<string, { employees: number; trainings: number; totalBudget: number; usedBudget: number; realizedCount: number }>();

    allDepts.forEach(d => {
      const deptId = String(d.id);
      const deptEmployees = employees.filter(e => String(e.department_id) === deptId);
      const deptAssignments = assignments.filter(a => String(a.department_id) === deptId && a.year_id === activeYear?.id);
      
      const totalBudget = deptAssignments.reduce((acc, a) => acc + (a.budget_override || 50000), 0);
      const usedBudget = deptAssignments
        .filter(a => a.status === "completed")
        .reduce((acc, a) => acc + (a.budget_override || 50000), 0);

      map.set(deptId, {
        employees: deptEmployees.length,
        trainings: deptAssignments.length,
        totalBudget,
        usedBudget,
        realizedCount: deptAssignments.filter(a => a.status === "completed").length
      });
    });

    return map;
  }, [allDepts, employees, assignments, activeYear]);

  const filteredDepts = useMemo(() => {
    return allDepts.filter(d => 
      String(d.id) !== "100" &&
      d.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allDepts, searchTerm]);

  if (loadingDepts) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center gap-6">
        <div className="relative">
          <Activity className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
          <div className="absolute inset-0 bg-[var(--accent-crimson)] opacity-20 blur-xl animate-pulse" />
        </div>
        <Text variant="small" weight={700} className="tracking-[0.3em] uppercase text-[var(--text-muted)]">{t("analyzingStructure")}</Text>
      </div>
    );
  }

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Pinned Header === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex-1">
            <Heading level={1}>
              {t("overviewTitle")} <span className="text-[var(--accent-crimson)]">{t("overviewSubtitle")}</span>
            </Heading>
          </div>
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <StatTile label={t("units")} value={filteredDepts.length} />
            <StatTile label={t("employees")} value={employees.length} />
            <StatTile label={t("realizations")} value={assignments.filter(a => a.year_id === activeYear?.id && a.status === "completed").length} />
          </div>
        </header>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-y-auto pr-6 custom-scrollbar pb-20">
          <Stack gap={48}>
            {/* Global Controls Group */}
            <Stack gap={16}>
              {/* High-Energy Toolbar */}
              <div className="flex items-center gap-4 py-3 sticky top-0 z-50 bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] p-3 pr-5 shadow-2xl shadow-black/5">
                <div className="relative flex-1 group">
                  <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
                  <Input 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)} 
                    placeholder={t("searchPlaceholder")} 
                    className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
                  />
                  {searchTerm && <button onClick={() => setSearchTerm("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {(["row", "card"] as const).map(mode => (
                    <button 
                      key={mode} 
                      onClick={() => setViewMode(mode)} 
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5"}`}
                    >
                      {mode === "row" ? <List size={22} /> : <LayoutGrid size={22} />}
                    </button>
                  ))}
                </div>

                <PlusRotateButton primary="var(--accent-crimson)" onClick={() => setAdding(true)} style={{ width: 52, height: 52, borderRadius: 20 }} />
              </div>
            </Stack>

            {/* Cinematic Data View */}
            <div className={viewMode === "row" ? "flex flex-col gap-4" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
              {filteredDepts.map((d, idx) => (
                viewMode === "row" 
                  ? <DeptRow key={d.id} index={idx} dept={d} stats={stats.get(String(d.id))} onClick={() => setSelectedDeptId(String(d.id))} />
                  : <DeptCard key={d.id} index={idx} dept={d} stats={stats.get(String(d.id))} onClick={() => setSelectedDeptId(String(d.id))} />
              ))}
            </div>

            {/* Empty State (Alive) */}
            {filteredDepts.length === 0 && (
              <div className="py-40 text-center animate-in fade-in zoom-in-95 duration-700">
                <Stack gap={32}>
                  <div className="relative inline-block mx-auto mb-4">
                    <Building2 size={84} className="text-[var(--accent-crimson)] opacity-5" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle,var(--primary-soft)_0%,transparent_80%)] blur-3xl animate-pulse" />
                  </div>
                  <div>
                    <Heading level={2} italic className="mb-4 opacity-80">{t("noStructuralMatches")}</Heading>
                    <Text variant="muted" className="max-w-md mx-auto leading-relaxed">
                      {t("adjustSearch")}
                    </Text>
                  </div>
                  <button 
                    onClick={() => setSearchTerm("")}
                    className="mx-auto h-14 px-10 rounded-[20px] bg-black/5 hover:bg-black/10 text-[10px] font-black uppercase tracking-[0.2em] transition-all"
                  >
                    {t("resetFilter")}
                  </button>
                </Stack>
              </div>
            )}
          </Stack>
        </div>

        {selectedDeptId && (
          <DepartmentDetailPanel 
            id={selectedDeptId} 
            onClose={() => setSelectedDeptId(null)} 
          />
        )}

        <AddDepartmentDialog 
          open={adding} 
          onClose={() => setAdding(false)} 
        />
      </Stack>
    </PageWrapper>
  );
};

// ─── Internal Micro-Components ───────────────────────────────────────────────

interface DeptCompProps {
  index: number;
  dept: any;
  stats: any;
  onClick: () => void;
}

const DeptRow: React.FC<DeptCompProps> = ({ index, dept, stats: s, onClick }) => {
  const { t } = useTranslation("departments");
  const progress = s.totalBudget > 0 ? (s.usedBudget / s.totalBudget) * 100 : 0;
  const { color, theme } = getDeptColor(dept.name);
  const barColor = progress >= 100 ? "var(--color-ok)" : color;
  
  return (
    <Row 
      height={100} 
      onClick={onClick}
      theme={theme}
      config={{ iridescence: 0.1, glow: 0.6 }}
    >
      <div className="flex items-center gap-8 px-10 h-full">
        <div className="w-12 h-12 rounded-[20px] shrink-0 bg-white shadow-xl flex items-center justify-center transition-transform hover:scale-110" style={{ color }}>
          <Building2 size={24} strokeWidth={1.5} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <Text variant="small" weight={700} className="opacity-40">REF {String(index + 1).padStart(3, '0')}</Text>
            {dept.isApi && <Badge variant="outline" className="h-5 px-3 text-[7px] font-black uppercase border-current" style={{ color }}>{t("system")}</Badge>}
          </div>
          <Heading level={3} className="truncate">{dept.name}</Heading>
        </div>

        <div className="flex gap-16 items-center shrink-0">
          <div className="text-center min-w-[80px]">
            <Text weight={700} className="font-mono text-2xl leading-none mb-1">{s.employees}</Text>
            <Text variant="small" weight={700} className="opacity-30">{t("staff")}</Text>
          </div>
          
          <div className="text-center min-w-[80px]">
            <div className="flex items-baseline justify-center gap-1 mb-1">
              <Text weight={700} className="font-mono text-2xl leading-none">{s.realizedCount}</Text>
              <Text weight={700} className="font-mono text-sm opacity-20">/{s.trainings}</Text>
            </div>
            <Text variant="small" weight={700} className="opacity-30">{t("realized")}</Text>
          </div>

          <div className="w-48">
            <div className="flex justify-between mb-2">
              <Text weight={700} className="font-mono text-[10px] opacity-40">{fmt(s.usedBudget)} DA</Text>
              <Text weight={700} className="font-mono text-[10px]" style={{ color: barColor }}>{Math.round(progress)}%</Text>
            </div>
            <div className="h-1.5 rounded-full bg-black/5 overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_currentcolor]"
                style={{ width: `${progress}%`, backgroundColor: barColor, color: barColor }} 
              />
            </div>
          </div>
        </div>

        <ChevronRight size={18} className="opacity-20 ml-4" />
      </div>
    </Row>
  );
};

const DeptCard: React.FC<DeptCompProps> = ({ index, dept, stats: s, onClick }) => {
  const { t } = useTranslation("departments");
  const progress = s.totalBudget > 0 ? (s.usedBudget / s.totalBudget) * 100 : 0;
  const { color, theme } = getDeptColor(dept.name);
  const barColor = progress >= 100 ? "oklch(65% 0.2 160)" : color;
  
  return (
    <Card 
      width="100%" 
      height={260} 
      theme={theme}
      config={{ lift: 12, glow: 0.8, iridescence: 0.2 }} 
      onClick={onClick}
    >
      <div className="flex flex-col h-full p-6 box-border">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-10 h-10 rounded-2xl shrink-0 bg-white shadow-lg flex items-center justify-center" style={{ color }}>
            <Building2 size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <Text variant="small" weight={700} className="opacity-40">REF {String(index + 1).padStart(3, '0')}</Text>
              {dept.isApi && <Badge variant="outline" className="h-4 px-2 text-[6px] font-black uppercase border-current" style={{ color }}>{t("system")}</Badge>}
            </div>
            <Heading level={4} className="line-clamp-2 leading-tight">{dept.name}</Heading>
          </div>
        </div>

        <div className="flex gap-10 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Users size={14} className="opacity-30" />
              <Text weight={700} className="font-mono text-xl">{s.employees}</Text>
            </div>
            <Text variant="small" weight={700} className="opacity-30">{t("staff")}</Text>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GraduationCap size={14} className="opacity-30" />
              <Text weight={700} className="font-mono text-xl">{s.realizedCount}</Text>
            </div>
            <Text variant="small" weight={700} className="opacity-30">{t("training")}</Text>
          </div>
        </div>

        <div className="mt-auto">
          <div className="flex justify-between mb-2">
            <Text weight={700} className="font-mono text-[10px] opacity-40">{fmt(s.usedBudget)} DA</Text>
            <Text weight={700} className="font-mono text-[10px]" style={{ color: barColor }}>{Math.round(progress)}%</Text>
          </div>
          <div className="h-2 rounded-full bg-black/5 overflow-hidden">
            <div 
              className="h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_currentcolor]"
              style={{ width: `${progress}%`, backgroundColor: barColor, color: barColor }} 
            />
          </div>
        </div>
      </div>
    </Card>
  );
};

export default DepartmentsOverview;

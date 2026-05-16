import React, { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  Users,
  ShieldCheck,
  Loader2,
  X,
  ChevronRight,
  LayoutGrid,
  List,
  Building2,
  ChevronDown,
  Check,
  Briefcase
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { api } from "../../lib/api";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { Card } from "../../components/ui/card";
import { Row } from "../../components/ui/row";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Select";
import { DateInput } from "../../components/ui/DateInput";
import { FormGroup } from "../../components/layout/FormGroup";
import EmployeeDetailPanel from "./EmployeeDetail";
import { useToast } from "../../components/ui/toast-tsx";
import type { Department, Grade } from "@hify/shared";

// ─── Per-grade accent palette ───────────────────────────────────────────
const GRADE_CONFIG: Record<string, { color: string; theme: any; labelKey: string }> = {
  cadre:      { color: "#3b82f6", theme: { L: 0.98, C: 0.01, H: 220 }, labelKey: "cadre" },
  maitrise:   { color: "var(--success)", theme: { L: 0.98, C: 0.01, H: 160 }, labelKey: "maitrise" },
  "maîtrise": { color: "var(--success)", theme: { L: 0.98, C: 0.01, H: 160 }, labelKey: "maitrise" },
  execution:  { color: "var(--color-warn)", theme: { L: 0.98, C: 0.01, H: 45  }, labelKey: "execution" },
  "exécution":{ color: "var(--color-warn)", theme: { L: 0.98, C: 0.01, H: 45  }, labelKey: "execution" },
};

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);

const EmployeesPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();

  const initialDeptId = searchParams.get("deptId");
  const [searchTerm, setSearchTerm] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [ateFilter, setAteFilter] = useState(false);
  const [deptFilter, setDeptFilter] = useState<number[]>(initialDeptId ? [Number(initialDeptId)] : []);
  const [viewMode, setViewMode] = useState<"row" | "card">("row");
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const dId = searchParams.get("deptId");
    if (dId) setDeptFilter([Number(dId)]);
  }, [searchParams]);

  const { data: employees = [], isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (e.speciality?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesGrade = gradeFilter === "ALL" || e.grade?.toLowerCase() === gradeFilter.toLowerCase();
      const matchesDept = deptFilter.length === 0 || deptFilter.includes(Number(e.department_id));
      const matchesAte = !ateFilter || e.ate_status === "active";
      return matchesSearch && matchesGrade && matchesDept && matchesAte;
    });
  }, [employees, searchTerm, gradeFilter, ateFilter, deptFilter]);

  const deptMap = useMemo(() => {
    const map = new Map<number, string>();
    departments.forEach(d => map.set(d.id!, d.name));
    return map;
  }, [departments]);

  const clearDeptFilter = () => {
    searchParams.delete("deptId");
    setSearchParams(searchParams);
    setDeptFilter([]);
  };

  if (loadingEmployees || loadingDepts) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center gap-6">
        <div className="relative">
          <Loader2 className="animate-spin text-[var(--accent-crimson)]" size={48} strokeWidth={1.5} />
          <div className="absolute inset-0 bg-[var(--accent-crimson)] opacity-20 blur-xl animate-pulse" />
        </div>
        <Text variant="small" weight={700} className="tracking-[0.3em] uppercase text-[var(--text-muted)]">{t("employees.scanningWorkforce")}</Text>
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
              {deptFilter.length === 1 ? t("employees.direction") : t("employees.personnel")}{" "}
              <span className="text-[var(--accent-crimson)]">{t("employees.overview")}</span>
            </Heading>
            {deptFilter.length > 0 && (
              <div className="flex items-center gap-3 mt-4 px-4 py-2 bg-[rgba(227,18,30,0.06)] rounded-xl w-fit group transition-all hover:bg-[rgba(227,18,30,0.1)]">
                <Text variant="small" weight={700} className="text-[var(--accent-crimson)]">
                  {deptFilter.length === 1 ? (deptMap.get(deptFilter[0]) || t("employees.unknown")) : t("employees.directionsSelected", { count: deptFilter.length })}
                </Text>
                <button onClick={clearDeptFilter} className="text-[var(--accent-crimson)] opacity-50 hover:opacity-100 transition-opacity"><X size={14} /></button>
              </div>
            )}
          </div>
          <div className="flex gap-12 flex-shrink-0 mb-4 pr-6">
            <HeaderStat label={t("employees.totalAgents")} value={fmt(employees.length)} />
            <HeaderStat label={t("employees.activeMatch")} value={fmt(filteredEmployees.length)} />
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
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("employees.searchPlaceholder")}
                    className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
                  />
                  {searchTerm && <button onClick={() => setSearchTerm("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
                  {(["ALL", "CADRE", "MAITRISE", "EXECUTION"] as const).map(o => (
                    <button 
                      key={o} 
                      onClick={() => setGradeFilter(o)}
                      className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${gradeFilter === o ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                    >
                      {o === "ALL" ? t("employees.all") : t(`employees.${o.toLowerCase() as any}`)}
                    </button>
                  ))}
                </div>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <button
                  onClick={() => setAteFilter(a => !a)}
                  className={`h-11 px-6 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all duration-500 flex items-center gap-3 ${ateFilter ? "bg-[var(--color-ok)]/10 text-[var(--color-ok)] border-[var(--color-ok)]/30 shadow-[0_0_20px_rgba(34,197,94,0.2)]" : "bg-black/5 text-[var(--text-muted)] border-transparent"}`}
                  style={{ border: '1px solid' }}
                >
                  <ShieldCheck size={16} className={ateFilter ? "animate-pulse" : ""} /> {t("employees.ateFilter")}
                </button>

                <div className="w-px h-8 bg-black/5 mx-1" />

                <DeptMultiSelect departments={departments} value={deptFilter} onChange={setDeptFilter} />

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

                <PlusRotateButton primary="var(--accent-crimson)" style={{ width: 52, height: 52, borderRadius: 20 }} onClick={() => setCreateOpen(true)} />
              </div>
            </Stack>

            {/* Cinematic Workforce View */}
            <div className={viewMode === "row" ? "flex flex-col gap-3" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8"}>
              {filteredEmployees.map((e) => (
                viewMode === "row" 
                  ? <EmpRow key={e.id} employee={e} deptName={deptMap.get(Number(e.department_id))} onClick={() => setSelectedEmpId(e.id || null)} />
                  : <EmpCard key={e.id} employee={e} deptName={deptMap.get(Number(e.department_id))} onClick={() => setSelectedEmpId(e.id || null)} />
              ))}
            </div>

            {/* Empty State (Cinematic Centering) */}
            {filteredEmployees.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[400px] animate-in fade-in zoom-in-95 duration-700">
                <Stack gap={32} className="text-center">
                  <div className="relative inline-block mx-auto mb-4">
                    <Users size={84} className="text-[var(--accent-crimson)] opacity-5" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle,var(--primary-soft)_0%,transparent_80%)] blur-3xl animate-pulse" />
                  </div>
                  <div>
                    <Heading level={2} italic className="mb-4 opacity-80">{t("employees.agentNotFound")}</Heading>
                    <Text variant="muted" className="max-w-md mx-auto leading-relaxed">
                      {t("employees.emptyHint")}
                    </Text>
                  </div>
                  <button 
                    onClick={() => { setSearchTerm(""); setGradeFilter("ALL"); setDeptFilter([]); setAteFilter(false); }}
                    className="mx-auto h-14 px-10 rounded-[20px] bg-black/5 hover:bg-black/10 text-[10px] font-black uppercase tracking-[0.2em] transition-all"
                  >
                    {t("employees.clearFilters")}
                  </button>
                </Stack>
              </div>
            )}
          </Stack>
        </div>

        {selectedEmpId && (
          <EmployeeDetailPanel
            id={selectedEmpId}
            onClose={() => setSelectedEmpId(null)}
          />
        )}

        {createOpen && (
          <CreateEmployeeDialog
            departments={departments}
            onClose={() => setCreateOpen(false)}
            onSaved={async (data) => {
              await api.employees.create({ ...data, id: parseInt(data.id, 10) });
              qc.invalidateQueries({ queryKey: ["employees"] });
              toast.success(t("employees.personnelCreated"), { description: t("employees.personnelCreatedDesc", { name: data.name }) });
              setCreateOpen(false);
            }}
          />
        )}
      </Stack>
    </PageWrapper>
  );
};

// ─── Internal Micro-Components ───────────────────────────────────────────────

const HeaderStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="text-center px-6">
    <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
    <div className="font-serif text-5xl text-[var(--text-main)] leading-none tracking-tighter">{value}</div>
  </div>
);

const EmpRow: React.FC<{ employee: any; deptName?: string; onClick: () => void }> = ({ employee: e, deptName, onClick }) => {
  const { t } = useTranslation();
  const cfg = GRADE_CONFIG[e.grade?.toLowerCase() || ""] || GRADE_CONFIG.execution;
  
  return (
    <Row height={84} onClick={onClick}>
      <div className="flex items-center gap-6 px-10 h-full">
        <div className="w-11 h-11 rounded-[16px] shrink-0 bg-white shadow-xl flex items-center justify-center font-serif text-xl border border-black/5" style={{ color: cfg.color }}>
          {e.name.charAt(0)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <Text variant="small" weight={700} className="opacity-60">{t("employees.id")}-{String(e.id).padStart(4,'0')}</Text>
            {e.ate_status === "active" && <Badge variant="success" className="h-5 px-3 text-[7px] font-black uppercase">{t("employees.ateFilter")}</Badge>}
          </div>
          <Heading level={3} className="truncate">{e.name}</Heading>
        </div>

        <div className="flex gap-12 items-center shrink-0">
          <div className="min-w-[120px]">
            <Text variant="small" weight={700} className="opacity-55 mb-2">{t("employees.grade")}</Text>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full shadow-[0_0_8px_currentcolor]" style={{ color: cfg.color, backgroundColor: cfg.color }} />
              <Text weight={700} className="text-sm" style={{ color: cfg.color }}>{t(`employees.${cfg.labelKey as any}`)}</Text>
            </div>
          </div>
          
          <div className="min-w-[200px]">
            <Text variant="small" weight={700} className="opacity-55 mb-2">{t("employees.unit")}</Text>
            <div className="flex items-center gap-2">
              <Building2 size={14} className="opacity-55" />
              <Text weight={700} className="text-sm truncate">{deptName || t("employees.unassigned")}</Text>
            </div>
          </div>

          <div className="min-w-[140px]">
            <Text variant="small" weight={700} className="opacity-55 mb-2">{t("employees.speciality")}</Text>
            <div className="flex items-center gap-2">
              <Briefcase size={14} className="opacity-55" />
              <Text weight={700} className="text-sm truncate">{e.speciality || t("employees.generalist")}</Text>
            </div>
          </div>
        </div>

        <ChevronRight size={18} className="opacity-40 ml-4" />
      </div>
    </Row>
  );
};

const EmpCard: React.FC<{ employee: any; deptName?: string; onClick: () => void }> = ({ employee: e, deptName, onClick }) => {
  const { t } = useTranslation();
  const cfg = GRADE_CONFIG[e.grade?.toLowerCase() || ""] || GRADE_CONFIG.execution;
  
  return (
    <Card width="100%" height={260} onClick={onClick}>
      <div className="flex flex-col h-full p-6 box-border">
        <div className="flex justify-between items-start mb-6">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-xl flex items-center justify-center font-serif text-3xl border border-black/5" style={{ color: cfg.color }}>
            {e.name.charAt(0)}
          </div>
          {e.ate_status === "active" && (
            <div className="px-3 py-1.5 bg-[var(--color-ok)]/10 text-[var(--color-ok)] rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(34,197,94,0.1)]">
              <ShieldCheck size={14} />
              <Text weight={700} className="text-[10px] tracking-widest uppercase">{t("employees.ateFilter")}</Text>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Text variant="small" weight={700} className="opacity-55">{t("employees.id")}-{e.id}</Text>
            <div className="w-1 h-1 rounded-full bg-black/10" />
            <Text variant="small" weight={700} style={{ color: cfg.color }}>{t(`employees.${cfg.labelKey as any}`)}</Text>
          </div>
          <Heading level={4} className="line-clamp-2 leading-tight mb-2">{e.name}</Heading>
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Building2 size={13} className="opacity-55" />
            <Text weight={600} className="text-xs truncate">{deptName || t("employees.unassigned")}</Text>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-black/5 flex items-center justify-between">
          <Text weight={700} className="text-xs opacity-60 italic">{e.speciality || t("employees.generalist")}</Text>
          <div className="flex items-center gap-1 group" style={{ color: cfg.color }}>
            <Text variant="small" weight={700} className="text-[10px]">{t("employees.profile")}</Text>
            <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
          </div>
        </div>
      </div>
    </Card>
  );
};

// ─── Custom Modal & Controls ──────────────────────────────────────────────────

const DeptMultiSelect: React.FC<{ departments: Department[]; value: number[]; onChange: (v:number[])=>void }> = ({ departments, value, onChange }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(!open)}
        className={`h-11 px-5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all flex items-center gap-3 border ${value.length > 0 ? "bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)] border-[var(--accent-crimson)]/30" : "bg-black/5 text-[var(--text-muted)] border-transparent"}`}
      >
        <Building2 size={14} /> {value.length === 0 ? t("employees.directions") : t("employees.unitsSelected", { count: value.length })}
        <ChevronDown size={12} className={`transition-transform duration-500 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[100]" onClick={() => setOpen(false)} />
          <div className="absolute top-[calc(100%+8px)] right-0 z-[110] bg-white border border-[rgba(0,0,0,0.08)] rounded-[24px] p-3 min-w-[280px] max-h-[320px] overflow-y-auto shadow-2xl animate-in fade-in slide-in-from-top-2">
            {value.length > 0 && (
              <button 
                onClick={() => onChange([])} 
                className="w-full p-3 mb-2 rounded-xl bg-[rgba(227,18,30,0.06)] text-[var(--accent-crimson)] font-black text-[9px] uppercase tracking-[0.15em] text-left"
              >
                {t("employees.clearSelection")}
              </button>
            )}
            {departments.map(d => {
              const checked = value.includes(d.id as number);
              return (
                <label 
                  key={d.id} 
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${checked ? "bg-[rgba(227,18,30,0.04)]" : "hover:bg-black/5"}`}
                  onClick={() => onChange(checked ? value.filter(v => v !== d.id) : [...value, d.id as number])}
                >
                  <div className={`w-4 h-4 rounded-md flex items-center justify-center border-2 transition-all ${checked ? "bg-[var(--accent-crimson)] border-[var(--accent-crimson)]" : "border-black/10"}`}>
                    {checked && <Check size={10} color="#fff" />}
                  </div>
                  <Text weight={checked ? 700 : 500} className="text-sm truncate">{d.name}</Text>
                </label>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

const CreateEmployeeDialog: React.FC<{
  departments: Department[];
  onClose: () => void;
  onSaved: (data: any) => Promise<void>;
}> = ({ departments, onClose, onSaved }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    id: "",
    name: "", grade: "execution", department_id: undefined as number | undefined,
    speciality: "", ate_status: "none", start_date: "", is_active: true,
  });
  const [saving, setSaving] = useState(false);

  const isValid = !isNaN(parseInt(form.id, 10)) && form.name.trim().length > 0 && form.department_id !== undefined;

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card 
        width="100%" 
        height="100%" 
        theme="white"
        interactive={false}
        config={{ radius: 40 }}
        className="relative max-w-[880px] max-h-[85vh] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        {/* Header Section */}
        <div className="flex items-center justify-between p-10 border-b border-[var(--border)] bg-black/[0.01]">
          <div className="flex items-center gap-12">
            <div className="flex items-center gap-6">
              <div className="w-14 h-14 rounded-3xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-xl shadow-[var(--accent-crimson)]/20">
                <Users size={32} strokeWidth={1.5} />
              </div>
              <Heading level={2} className="text-3xl tracking-tight">{t("employees.workforceRegistry")}</Heading>
            </div>

            <div className="w-px h-10 bg-black/10" />

            <div className="flex items-center gap-3 px-5 py-2 rounded-2xl bg-black/5 border border-black/5">
              <Text variant="small" weight={900} className="uppercase tracking-[0.15em] opacity-60">
                {t("employees.onboardingPortal")}
              </Text>
            </div>
          </div>
          <Button variant="ghost" onClick={onClose} className="w-12 h-12">
            <X size={20} className="opacity-55" />
          </Button>
        </div>

        {/* Content Section */}
        <div className="p-12 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          <div className="max-w-2xl mx-auto py-6">
            <Stack gap={40}>
              <div className="grid grid-cols-[140px_1fr] gap-8">
                <FormGroup label={t("employees.id")}>
                  <Input 
                    autoFocus
                    value={form.id} 
                    onChange={e => setForm({...form, id: e.target.value})} 
                    placeholder="0000"
                    className="h-20 text-2xl font-black text-center tracking-widest rounded-3xl bg-black/[0.02] border-transparent focus:bg-white transition-all duration-500"
                  />
                </FormGroup>
                <FormGroup label={t("employees.agentIdentity")}>
                  <Input 
                    value={form.name} 
                    onChange={e => setForm({...form, name: e.target.value})} 
                    placeholder={t("employees.namePlaceholder")}
                    className="text-3xl font-serif h-20 rounded-3xl bg-black/[0.02] border-transparent focus:bg-white shadow-inner focus:shadow-2xl transition-all duration-500 px-8"
                  />
                </FormGroup>
              </div>

              <div className="grid grid-cols-2 gap-12">
                <FormGroup label={t("employees.hierarchicalGrade")}>
                  <div className="flex p-1.5 bg-black/[0.04] rounded-2xl gap-1">
                    {(["cadre", "maitrise", "execution"] as const).map(g => (
                      <button 
                        key={g} 
                        onClick={() => setForm({...form, grade: g})}
                        className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${form.grade === g ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                      >
                        {t(`employees.${g as any}`)}
                      </button>
                    ))}
                  </div>
                </FormGroup>
                <FormGroup label={t("employees.ateQualification")}>
                  <Select 
                    value={form.ate_status} 
                    onChange={v => setForm({...form, ate_status: v})} 
                    options={[
                      { value: "none", label: t("employees.none") },
                      { value: "active", label: t("employees.activeAte") },
                      { value: "inactive", label: t("employees.inactive") }
                    ]}
                  />
                </FormGroup>
              </div>

              <FormGroup label={t("employees.primaryAssignment")}>
                <Select 
                  value={form.department_id ?? ""} 
                  onChange={v => setForm({...form, department_id: v as number})} 
                  placeholder={t("employees.deptPlaceholder")}
                  options={departments.map(d => ({ value: d.id!, label: d.name }))}
                />
              </FormGroup>

              <div className="grid grid-cols-2 gap-12">
                <FormGroup label={t("employees.role")}>
                  <Input 
                    value={form.speciality} 
                    onChange={e => setForm({...form, speciality: e.target.value})} 
                    placeholder={t("employees.rolePlaceholder")}
                    className="h-14 font-bold"
                  />
                </FormGroup>
                <FormGroup label={t("employees.startDate")}>
                  <DateInput 
                    value={form.start_date} 
                    onChange={v => setForm({...form, start_date: v})} 
                    className="h-14"
                  />
                </FormGroup>
              </div>

              <div className="flex items-center justify-between p-6 rounded-3xl bg-black/[0.02] border border-[var(--border)] mt-4">
                <Stack gap={4}>
                  <Text variant="small" weight={800} className="uppercase tracking-widest">{t("employees.activeStatus")}</Text>
                  <Text variant="muted" size="xs">{t("employees.activeStatusDesc")}</Text>
                </Stack>
                <button 
                  onClick={() => setForm({...form, is_active: !form.is_active})}
                  className={`w-14 h-8 rounded-full p-1.5 transition-all duration-500 flex items-center ${form.is_active ? 'bg-[var(--color-ok)]' : 'bg-black/10'}`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-500 ${form.is_active ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="flex gap-6 mt-6 pt-10 border-t border-[var(--border)]">
                <Button variant="ghost" className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" onClick={onClose}>{t("employees.discard")}</Button>
                <Button 
                  variant="primary" 
                  className="flex-[2.5] h-14 shadow-xl shadow-[var(--accent-crimson)]/20 text-sm font-black tracking-widest" 
                  onClick={async () => { setSaving(true); await onSaved(form); }} 
                  disabled={saving || !isValid} 
                  isLoading={saving}
                >
                  {t("employees.commit")}
                </Button>
              </div>
            </Stack>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default EmployeesPage;

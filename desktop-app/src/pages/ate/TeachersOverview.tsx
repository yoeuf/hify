import React, { useState, useMemo } from "react";
import { normalize } from "../../utils/normalize";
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
  Loader2,
} from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { EmptyState } from "../../components/ui/EmptyState";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import { useToast } from "../../components/ui/toast-tsx";
import type { Teacher, Employee } from "@hify/shared";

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
  const [createOpen, setCreateOpen] = useState(false);
  const toast = useToast();

  const { data: teachers = [], isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: api.teachers.list,
  });

  const filtered = useMemo(() => {
    return teachers.filter(t => {
      const matchesSearch =
        normalize(t.name).includes(normalize(searchTerm)) ||
        (t.email ? normalize(t.email).includes(normalize(searchTerm)) : false);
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
        <Text weight={700} className="text-[10px] uppercase tracking-[0.3em] opacity-60">{t("actions.loadingDirectory")}</Text>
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
              {t("directoryTitle")}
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
          
          <div className="flex items-center gap-4 sticky top-0 z-50 p-3 pr-5 relative isolate">
            <div className="absolute inset-0 -z-[1] bg-white/70 backdrop-blur-xl rounded-[28px] border border-[var(--border)] shadow-2xl shadow-black/5 overflow-hidden pointer-events-none" />
            <div className="relative flex-1 group">
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-crimson)] transition-all duration-300" />
              <Input 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                placeholder={t("filters.searchInstructors")} 
                className="pl-14 h-12 bg-transparent border-none focus:ring-0 text-base font-medium placeholder:text-[var(--text-muted)] placeholder:opacity-50"
              />
              {searchTerm && <button onClick={() => setSearchTerm("")} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"><X size={18} /></button>}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["ALL", "INTERNAL", "EXTERNAL"] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setTypeFilter(f)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${typeFilter === f ? "bg-white text-[var(--text-main)] shadow-lg shadow-black/5 scale-[1.01]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                >
                  {f === "ALL" ? t("filters.all") : f === "INTERNAL" ? t("status.internal") : t("status.external")}
                </button>
              ))}
            </div>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <button
              onClick={() => setActiveOnly(a => !a)}
              className={`h-11 px-6 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all duration-500 flex items-center gap-3 ${activeOnly ? "bg-[var(--color-ok)]/10 text-[var(--color-ok)] border-[var(--color-ok)]/30 shadow-[0_0_20px_rgba(34,197,94,0.2)]" : "bg-black/5 text-[var(--text-muted)] border-transparent"}`}
              style={{ border: '1px solid' }}
            >
              <UserCheck size={16} className={activeOnly ? "animate-pulse" : ""} /> {t("filters.activeOnly")}
            </button>

            <div className="w-px h-8 bg-black/5 mx-1" />

            <div className="flex p-1 bg-[rgba(0,0,0,0.05)] rounded-2xl gap-1">
              {(["table", "cards"] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${viewMode === mode ? "bg-white text-[var(--accent-crimson)] shadow-lg shadow-black/5 scale-105" : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5"}`}
                >
                  {mode === "table" ? <List size={22} /> : <LayoutGrid size={22} />}
                </button>
              ))}
            </div>

            <PlusRotateButton primary="var(--accent-crimson)" style={{ width: 52, height: 52, borderRadius: 20 }} onClick={() => setCreateOpen(true)} />
          </div>



          {/* Directory Content */}
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-20">
            {filtered.length === 0 ? (
              <EmptyState icon={Users} title={t("labels.noMatches")} />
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

        {createOpen && (
          <AddTeacherDialog
            existingTeachers={teachers}
            onClose={() => setCreateOpen(false)}
            onPickInternal={async (emp) => {
              await api.teachers.create({
                name: emp.name,
                employee_id: emp.id,
                is_external: false,
                is_active: true,
              });
              queryClient.invalidateQueries({ queryKey: ["teachers"] });
              toast.success(t("messages.instructorCreated"), { description: emp.name });
              setCreateOpen(false);
            }}
            onAddExternal={async (data) => {
              await api.teachers.create({
                name: data.name,
                email: data.email || undefined,
                phone: data.phone || undefined,
                is_external: true,
                is_active: true,
              });
              queryClient.invalidateQueries({ queryKey: ["teachers"] });
              toast.success(t("messages.instructorCreated"), { description: data.name });
              setCreateOpen(false);
            }}
          />
        )}
      </Stack>
    </PageWrapper>
  );
}

// ─── Add Teacher Dialog (Internal + External tabs) ────────────────────────────

const AddTeacherDialog: React.FC<{
  existingTeachers: Teacher[];
  onClose: () => void;
  onPickInternal: (emp: Employee) => Promise<void>;
  onAddExternal: (data: { name: string; email: string; phone: string }) => Promise<void>;
}> = ({ existingTeachers, onClose, onPickInternal, onAddExternal }) => {
  const { t } = useTranslation("ate");
  const [tab, setTab] = useState<"internal" | "external">("internal");

  // Internal tab state
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState<number | null>(null);

  // External tab state
  const [extName, setExtName] = useState("");
  const [extEmail, setExtEmail] = useState("");
  const [extPhone, setExtPhone] = useState("");
  const [savingExt, setSavingExt] = useState(false);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const linkedIds = useMemo(
    () => new Set(existingTeachers.map((t) => t.employee_id).filter(Boolean)),
    [existingTeachers]
  );

  const available = useMemo(() => {
    const q = normalize(search);
    return employees
      .filter((e) => e.ate_status !== "none" && !linkedIds.has(e.id))
      .filter((e) => !q || normalize(e.name).includes(q));
  }, [employees, linkedIds, search]);

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card
        width="100%"
        height="auto"
        theme="white"
        interactive={false}
        config={{ radius: 40 }}
        className="relative max-w-[560px] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
        style={{ maxHeight: "80vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-8 pb-5 border-b border-[var(--border)] bg-black/[0.01] flex-none">
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-lg shadow-[var(--accent-crimson)]/20">
              <UserCheck size={24} strokeWidth={1.5} />
            </div>
            <Heading level={2} className="text-2xl tracking-tight">{t("actions.registerInstructor")}</Heading>
          </div>
          <Button variant="ghost" onClick={onClose} className="w-10 h-10">
            <X size={18} className="opacity-55" />
          </Button>
        </div>

        {/* Tab selector */}
        <div className="flex p-3 gap-1 bg-black/[0.02] border-b border-[var(--border)] flex-none">
          {(["internal", "external"] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setTab(mode)}
              className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-200 ${
                tab === mode
                  ? "bg-white text-[var(--accent-crimson)] shadow-md shadow-black/5"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              {mode === "internal" ? t("status.internalStaff") : t("status.externalPartner")}
            </button>
          ))}
        </div>

        {tab === "internal" ? (
          <>
            {/* Search */}
            <div className="p-4 border-b border-[var(--border)] flex-none">
              <div className="relative">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("labels.searchEmployee")}
                  className="pl-10 h-11 bg-black/[0.02] border-transparent focus:bg-white"
                />
                {search && (
                  <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Employee list */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {isLoading ? (
                <div className="py-16 flex flex-col items-center gap-3">
                  <Loader2 className="animate-spin text-[var(--text-muted)]" size={24} />
                  <Text variant="muted" className="text-xs">{t("labels.loadingEmployees")}</Text>
                </div>
              ) : available.length === 0 ? (
                <div className="py-16 flex flex-col items-center gap-3 text-center px-8">
                  <Users size={32} className="opacity-10" />
                  <Text variant="muted" className="text-sm">
                    {search ? t("labels.noEmployeeFound") : t("labels.allEmployeesAreTeachers")}
                  </Text>
                </div>
              ) : (
                <div className="p-3 flex flex-col gap-1">
                  {available.map((emp) => (
                    <button
                      key={emp.id}
                      disabled={saving !== null}
                      onClick={async () => {
                        setSaving(emp.id!);
                        await onPickInternal(emp);
                        setSaving(null);
                      }}
                      className="w-full text-left flex items-center gap-4 px-4 py-3 rounded-2xl hover:bg-black/[0.03] transition-colors disabled:opacity-50"
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 text-white"
                        style={{ background: `oklch(65% 0.2 ${(emp.name.charCodeAt(0) * 37) % 360})` }}
                      >
                        {emp.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Text weight={600} className="truncate leading-tight">{emp.name}</Text>
                        <Text variant="muted" className="text-[11px] capitalize">
                          {emp.grade}{emp.sub_department ? ` · ${emp.sub_department}` : ""}
                        </Text>
                      </div>
                      {saving === emp.id
                        ? <Loader2 size={16} className="animate-spin text-[var(--text-muted)] flex-shrink-0" />
                        : <ChevronRight size={16} className="opacity-30 flex-shrink-0" />
                      }
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[var(--border)] flex-none">
              <Text variant="muted" className="text-[11px] text-center">
                {t("labels.availableEmployeesCount", { count: available.length })}
                {linkedIds.size > 0 ? t("labels.alreadyTeachersCount", { count: linkedIds.size }) : ""}
              </Text>
            </div>
          </>
        ) : (
          /* External form */
          <div className="p-8 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Text variant="small" weight={700} className="uppercase tracking-widest opacity-50 text-[9px]">{t("labels.name")}</Text>
              <Input
                autoFocus
                value={extName}
                onChange={e => setExtName(e.target.value)}
                placeholder={t("labels.externalNamePlaceholder")}
                className="h-12"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Text variant="small" weight={700} className="uppercase tracking-widest opacity-50 text-[9px]">{t("labels.email")}</Text>
              <Input
                value={extEmail}
                onChange={e => setExtEmail(e.target.value)}
                placeholder={t("labels.emailExample")}
                className="h-12"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Text variant="small" weight={700} className="uppercase tracking-widest opacity-50 text-[9px]">{t("labels.phone")}</Text>
              <Input
                value={extPhone}
                onChange={e => setExtPhone(e.target.value)}
                placeholder={t("labels.phoneExample")}
                className="h-12"
              />
            </div>
            <div className="flex gap-3 pt-2 border-t border-[var(--border)]">
              <Button variant="ghost" className="flex-1 h-12" onClick={onClose}>{t("actions.cancel")}</Button>
              <Button
                variant="primary"
                className="flex-[2] h-12"
                disabled={!extName.trim() || savingExt}
                isLoading={savingExt}
                onClick={async () => {
                  setSavingExt(true);
                  await onAddExternal({ name: extName.trim(), email: extEmail.trim(), phone: extPhone.trim() });
                  setSavingExt(false);
                }}
              >
                {t("actions.save")}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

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
    <div
      onClick={onClick}
      className="h-[100px] bg-white/70 rounded-2xl border border-black/5 cursor-pointer hover:border-black/10 hover:shadow-md transition-all duration-200 flex items-center"
    >
      <div className="flex items-center gap-8 px-10 w-full">
        <div className="w-12 h-12 rounded-[20px] shrink-0 bg-white shadow-xl flex items-center justify-center text-lg font-bold" style={{ color }}>
          {t.name.charAt(0)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <Badge variant="outline" className={`w-auto px-3 text-[7px] uppercase font-black py-0 border-current`} style={{ color }}>
              {t.is_external ? trans("status.externalPartner") : trans("status.internalStaff")}
            </Badge>
          </div>
          <Heading level={3} className="truncate">{t.name}</Heading>
        </div>

        <div className="flex gap-16 items-center shrink-0">
          <div className="flex items-center gap-3">
            <Mail size={16} className="opacity-40" />
            <Text weight={700} className="text-sm opacity-60 truncate max-w-[200px]">{t.email || "—"}</Text>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={16} className="opacity-40" />
            <Text weight={700} className="text-sm opacity-60 font-mono">{t.phone || "—"}</Text>
          </div>
          <div className="min-w-[80px] text-right">
            <Text weight={700} className={`text-[10px] uppercase tracking-widest ${t.is_active ? "text-[var(--color-ok)]" : "opacity-55"}`}>
              {t.is_active ? trans("stats.active") : trans("stats.inactive")}
            </Text>
          </div>
        </div>

        <ChevronRight size={18} className="opacity-40 ml-4" />
      </div>
    </div>
  );
};

const TeacherCard: React.FC<TeacherProps> = ({ index, teacher: t, onClick }) => {
  const { t: trans } = useTranslation("ate");
  const { color, theme } = getTeacherTheme(t.name);
  return (
    <Card width="100%" height={260} onClick={onClick}>
      <div className="flex flex-col h-full p-8">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-12 h-12 rounded-2xl shrink-0 bg-white shadow-lg flex items-center justify-center text-xl font-bold" style={{ color }}>
            {t.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <div className={`w-1.5 h-1.5 rounded-full ${t.is_active ? "bg-[var(--color-ok)]" : "bg-black/20"}`} />
            </div>
            <Heading level={4} className="line-clamp-2 leading-tight">{t.name}</Heading>
          </div>
        </div>

        <Stack gap={12} className="mb-6 border-t border-black/[0.04] pt-6">
          <div className="flex items-center gap-3">
            <Mail size={14} className="opacity-40" />
            <Text weight={700} className="text-xs opacity-60 truncate">{t.email || trans("labels.contactInfoNone")}</Text>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={14} className="opacity-40" />
            <Text weight={700} className="text-xs opacity-60 font-mono">{t.phone || trans("labels.contactInfoNone")}</Text>
          </div>
        </Stack>

        <div className="mt-auto flex justify-between items-center">
           <Badge variant="outline" className="w-auto px-3 text-[8px] uppercase font-black py-1 border-current" style={{ color }}>
              {t.is_external ? trans("status.external") : trans("status.internal")}
           </Badge>
           <ChevronRight size={16} className="opacity-40" />
        </div>
      </div>
    </Card>
  );
};

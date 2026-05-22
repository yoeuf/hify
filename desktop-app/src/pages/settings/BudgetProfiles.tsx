import React, { useState, useMemo, useRef, useEffect } from "react";
import { normalize } from "../../utils/normalize";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  X, Trash2, Edit2, Users, Star, Loader2,
  Building2, UserCheck, Check, Search,
  Shield, Zap, Plus, Layers, ChevronLeft, ChevronDown,
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import { api } from "../../lib/api";
import { mono, serif } from "../../lib/tokens";
import type { BudgetProfile, Employee } from "@hify/shared";
import { Money } from "../../components/ui/Money";

// ─── types ────────────────────────────────────────────────────────────────────

type RuleType = "all" | "sub_department" | "grade" | "sub_department_grade" | "employee";
type GradeType = "cadre" | "maitrise" | "execution";

interface Rule {
  _id: string;
  type: RuleType;
  subDepartment: string;
  grades: GradeType[];
  employeeId: number | null;
}

interface ProfileForm {
  name: string;
  mission_fee: string;
  transport_fee: string;
  max_days: string;
  mission_per_night: boolean;
  transport_per_night: boolean;
}

// ─── helpers ─────────────────────────────────────────────────────────────────

const DEFAULT_CFG_KEY = "default_budget_profile_id";
const uid = () => Math.random().toString(36).slice(2, 9);
const fmt = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);

function emptyForm(): ProfileForm {
  return { name: "", mission_fee: "", transport_fee: "", max_days: "", mission_per_night: false, transport_per_night: false };
}

function emptyRule(): Rule {
  return { _id: uid(), type: "sub_department", subDepartment: "", grades: [], employeeId: null };
}

function profileFromForm(f: ProfileForm): Omit<BudgetProfile, "id"> {
  return {
    name: f.name.trim(),
    mission_fee: parseFloat(f.mission_fee) || 0,
    transport_fee: parseFloat(f.transport_fee) || 0,
    max_days: parseInt(f.max_days) || 0,
    mission_per_night: f.mission_per_night,
    transport_per_night: f.transport_per_night,
  };
}

function formFromProfile(p: BudgetProfile): ProfileForm {
  return {
    name: p.name,
    mission_fee: String(p.mission_fee),
    transport_fee: String(p.transport_fee),
    max_days: String(p.max_days),
    mission_per_night: p.mission_per_night,
    transport_per_night: p.transport_per_night,
  };
}

function evaluateRules(rules: Rule[], employees: Employee[]): Employee[] {
  if (rules.length === 0) return [];
  const matched = new Set<number>();
  for (const rule of rules) {
    for (const e of employees) {
      if (!e.id) continue;
      if (rule.type === "all") {
        matched.add(e.id);
      } else if (rule.type === "sub_department") {
        if (rule.subDepartment && e.sub_department === rule.subDepartment) matched.add(e.id);
      } else if (rule.type === "grade") {
        if (rule.grades.length > 0 && rule.grades.includes(e.grade as GradeType)) matched.add(e.id);
      } else if (rule.type === "sub_department_grade") {
        if (rule.subDepartment && rule.grades.length > 0 && e.sub_department === rule.subDepartment && rule.grades.includes(e.grade as GradeType)) matched.add(e.id);
      } else if (rule.type === "employee") {
        if (rule.employeeId && e.id === rule.employeeId) matched.add(e.id);
      }
    }
  }
  return employees.filter(e => e.id && matched.has(e.id));
}

// ─── constants ────────────────────────────────────────────────────────────────

const GRADE_CFG = {
  cadre:     { color: "#3b82f6", bg: "rgba(59,130,246,0.08)",  border: "rgba(59,130,246,0.25)" },
  maitrise:  { color: "#10b981", bg: "rgba(16,185,129,0.08)",  border: "rgba(16,185,129,0.25)" },
  execution: { color: "#f59e0b", bg: "rgba(245,158,11,0.08)",  border: "rgba(245,158,11,0.25)" },
} as const;

// ─── local primitives ─────────────────────────────────────────────────────────

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center gap-3">
    <span className="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-[var(--text-muted)] whitespace-nowrap">
      {children}
    </span>
    <div className="flex-1 h-px bg-[var(--border)]" />
  </div>
);

const BoolToggle: React.FC<{
  label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void;
}> = ({ label, sub, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`flex items-center gap-3 p-3 rounded-[var(--radius-md)] border text-left w-full transition-all duration-200 cursor-pointer ${
      checked
        ? "border-[var(--accent-crimson)]/30 bg-[var(--primary-soft)]"
        : "border-[var(--border)] bg-transparent hover:bg-[var(--bg-elevated)]"
    }`}
  >
    <div className={`relative flex-shrink-0 w-10 h-[22px] rounded-full transition-all duration-200 ${
      checked ? "bg-[var(--accent-crimson)]" : "bg-[var(--bg-elevated)] border border-[var(--border)]"
    }`}>
      <span className={`absolute top-[3px] w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${
        checked ? "left-[22px]" : "left-[3px]"
      }`} />
    </div>
    <div>
      <Text weight={600}>{label}</Text>
      {sub && <Text variant="muted" className="text-[11px] mt-0.5">{sub}</Text>}
    </div>
  </button>
);

const RateCell: React.FC<{ label: string; value: string; sub: string; color: string; money?: boolean }> = ({ label, value, sub, color, money }) => (
  <div>
    <Text variant="small" className="mb-1">{label}</Text>
    <p style={{ fontFamily: serif, fontSize: 17, color, lineHeight: 1, margin: 0 }}>
      {money ? <Money>{value}</Money> : value}
    </p>
    <p style={{ fontFamily: mono, fontSize: 9, color: "var(--text-muted)", marginTop: 2 }}>{sub}</p>
  </div>
);

// compact inline select for rule rows
const CompactSelect: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  emptyLabel?: string;
}> = ({ value, onChange, options, placeholder, emptyLabel }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-2 px-3 h-8 rounded-lg border text-[12px] font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
          open
            ? "border-[var(--accent-crimson)] bg-[var(--bg-card)] ring-4 ring-[var(--primary-soft)] text-[var(--text-main)]"
            : "border-[var(--border)] bg-[var(--bg-sidebar)] text-[var(--text-main)] hover:border-[var(--text-muted)]"
        }`}
      >
        <span>{selected ? selected.label : (placeholder ?? "—")}</span>
        <ChevronDown
          size={11}
          className={`text-[var(--text-muted)] transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute top-[calc(100%+4px)] left-0 z-[200] bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] overflow-hidden min-w-full">
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 text-[12px] font-bold transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                opt.value === value
                  ? "bg-[var(--primary-soft)] text-[var(--accent-crimson)]"
                  : "text-[var(--text-main)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              <span>{opt.label}</span>
              {opt.value === value && <Check size={11} className="text-[var(--accent-crimson)] ml-2 flex-shrink-0" />}
            </button>
          ))}
          {options.length === 0 && emptyLabel && (
            <div className="px-3 py-2 text-[12px] text-[var(--text-muted)]">{emptyLabel}</div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── main page ────────────────────────────────────────────────────────────────

export default function BudgetProfiles() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { t } = useTranslation("settings");

  const { data: profiles = [], isLoading: l1 } = useQuery({ queryKey: ["budget-profiles"], queryFn: api.budgetProfiles.list });
  const { data: employees = [], isLoading: l2 } = useQuery({ queryKey: ["employees"], queryFn: api.employees.list });
  const { data: configs = [] } = useQuery({ queryKey: ["configurations"], queryFn: api.configurations.list });
  const { data: subDepartments = [] } = useQuery({ queryKey: ["sub-departments"], queryFn: api.subDepartments });

  const defaultConfig = useMemo(() => configs.find(c => c.key === DEFAULT_CFG_KEY), [configs]);
  const defaultProfileId = defaultConfig ? Number(defaultConfig.value) : null;

  const employeeCountByProfile = useMemo(() => {
    const map = new Map<number | null, number>();
    employees.forEach(e => {
      const k = e.budget_profile_id ?? null;
      map.set(k, (map.get(k) ?? 0) + 1);
    });
    return map;
  }, [employees]);

  const unassignedCount = employeeCountByProfile.get(null) ?? 0;
  const assignedCount = employees.filter(e => e.budget_profile_id).length;

  const [createOpen, setCreateOpen] = useState(false);
  const [editProfile, setEditProfile] = useState<BudgetProfile | null>(null);
  const [assignProfile, setAssignProfile] = useState<BudgetProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BudgetProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState<number | null>(null);
  const [applyingDefault, setApplyingDefault] = useState(false);

  async function setDefault(profile: BudgetProfile) {
    setSettingDefaultId(profile.id!);
    try {
      if (defaultConfig?.id) {
        await api.configurations.update(defaultConfig.id, { key: DEFAULT_CFG_KEY, value: String(profile.id) });
      } else {
        await api.configurations.create({ key: DEFAULT_CFG_KEY, value: String(profile.id) });
      }
      qc.invalidateQueries({ queryKey: ["configurations"] });
    } finally {
      setSettingDefaultId(null);
    }
  }

  async function applyDefaultToUnassigned() {
    if (!defaultProfileId) return;
    setApplyingDefault(true);
    try {
      const unassigned = employees.filter(e => !e.budget_profile_id);
      await Promise.all(unassigned.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: defaultProfileId })));
      qc.invalidateQueries({ queryKey: ["employees"] });
    } finally {
      setApplyingDefault(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const affected = employees.filter(e => e.budget_profile_id === deleteTarget.id);
      await Promise.all(affected.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: undefined })));
      if (defaultConfig?.id && defaultProfileId === deleteTarget.id) {
        await api.configurations.delete(defaultConfig.id);
      }
      await api.budgetProfiles.delete(deleteTarget.id!);
      qc.invalidateQueries({ queryKey: ["budget-profiles"] });
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["configurations"] });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">

        {/* ── Pinned header ─────────────────────────────────────────────── */}
        <header className="flex-none">
          <div className="flex items-end justify-between">
            <Heading level={1}>
              {t("budgetProfilesTitle").split(" ")[0]} <span className="text-[var(--accent-crimson)]">{t("budgetProfilesTitle").split(" ")[1]}</span>
            </Heading>
            <div className="flex items-center gap-3 mb-3">
              <Button variant="ghost" size="sm" leftIcon={<ChevronLeft size={14} />} onClick={() => navigate("/settings")}>
                {t("navigation")}
              </Button>
              <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
                {t("newProfile")}
              </Button>
            </div>
          </div>
        </header>

        {/* ── Scrollable body ───────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          {(l1 || l2) ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <Loader2 size={28} className="animate-spin text-[var(--accent-crimson)]" />
              <Text variant="muted">{t("loading")}</Text>
            </div>
          ) : (
            <Stack gap={24}>

              {/* ── Stats ──────────────────────────────────────────────── */}
              <div className="grid grid-cols-3 gap-6">
                {[
                  { label: t("profilesDefined"), value: profiles.length,  colorClass: "text-[var(--text-main)]" },
                  { label: t("agentsAssigned"),  value: assignedCount,   colorClass: "text-[var(--color-ok)]" },
                  { label: t("unassigned"),      value: unassignedCount, colorClass: unassignedCount > 0 ? "text-amber-500" : "text-[var(--text-muted)]" },
                ].map(({ label, value, colorClass }) => (
                  <Card key={label} variant="magic">
                    <Card.Content>
                      <Stack gap={8}>
                        <Text variant="small">{label}</Text>
                        <p className={`text-2xl font-bold tracking-tight font-mono ${colorClass}`}>{value}</p>
                      </Stack>
                    </Card.Content>
                  </Card>
                ))}
              </div>

              {/* ── Default profile banner ────────────────────────────── */}
              {defaultProfileId && (() => {
                const def = profiles.find(p => p.id === defaultProfileId);
                return def ? (
                  <div className="flex items-center justify-between gap-4 px-6 py-4 rounded-[var(--radius-main)] bg-amber-50 border border-amber-200">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                        <Star size={16} className="text-amber-500" fill="currentColor" />
                      </div>
                      <div>
                        <Text variant="small" className="text-amber-700 tracking-[0.16em]">{t("defaultProfile")}</Text>
                        <p style={{ fontFamily: serif, fontSize: 17, color: "#78350f", lineHeight: 1.3, margin: 0 }}>{def.name}</p>
                      </div>
                    </div>
                    {unassignedCount > 0 && (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={applyingDefault ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
                        onClick={applyDefaultToUnassigned}
                        disabled={applyingDefault}
                        style={{ background: "#f59e0b", boxShadow: "0 4px 12px rgba(245,158,11,0.3)" }}
                      >
                        {t("applyToUnassigned").replace("{count}", String(unassignedCount))}
                      </Button>
                    )}
                  </div>
                ) : null;
              })()}

              {/* ── Profile grid ─────────────────────────────────────── */}
              <Stack gap={16}>
                <SectionLabel>{t("configuredProfiles")}</SectionLabel>
                {profiles.length === 0 ? (
                  <Card variant="normal">
                    <Card.Content className="p-16">
                      <div className="flex flex-col items-center gap-4 text-center">
                        <Layers size={40} className="text-[var(--text-muted)] opacity-40" />
                        <Stack gap={4}>
                          <Heading level={3}>{t("noProfileDefined")}</Heading>
                          <Text variant="muted">{t("createFirstProfile")}</Text>
                        </Stack>
                      </div>
                    </Card.Content>
                  </Card>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-5">
                    {profiles.map(p => (
                      <ProfileCard
                        key={p.id}
                        profile={p}
                        isDefault={p.id === defaultProfileId}
                        employeeCount={employeeCountByProfile.get(p.id!) ?? 0}
                        settingDefault={settingDefaultId === p.id}
                        onEdit={() => setEditProfile(p)}
                        onAssign={() => setAssignProfile(p)}
                        onSetDefault={() => setDefault(p)}
                        onDelete={() => setDeleteTarget(p)}
                      />
                    ))}
                  </div>
                )}
              </Stack>

            </Stack>
          )}
        </div>
      </Stack>

      {/* ── Drawers ───────────────────────────────────────────────────────── */}
      {(createOpen || editProfile) && (
        <ProfileDrawer
          mode={editProfile ? "edit" : "create"}
          initial={editProfile ? formFromProfile(editProfile) : emptyForm()}
          profileId={editProfile?.id}
          isDefault={editProfile?.id === defaultProfileId}
          defaultConfig={defaultConfig}
          employees={employees}
          subDepartments={subDepartments}
          onClose={() => { setCreateOpen(false); setEditProfile(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["budget-profiles"] });
            qc.invalidateQueries({ queryKey: ["employees"] });
            qc.invalidateQueries({ queryKey: ["configurations"] });
            setCreateOpen(false);
            setEditProfile(null);
          }}
          onDelete={editProfile ? () => { setDeleteTarget(editProfile); setEditProfile(null); } : undefined}
        />
      )}

      {assignProfile && (
        <AssignDrawer
          profile={assignProfile}
          employees={employees}
          subDepartments={subDepartments}
          onClose={() => setAssignProfile(null)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["employees"] });
            setAssignProfile(null);
          }}
        />
      )}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t("deleteProfileTitle")}
        description={deleteTarget ? t("deleteProfileDesc").replace("{name}", deleteTarget.name) : ""}
        confirmLabel={t("delete")}
        loading={deleting}
        requirePassword={false}
      />

      <style>{`
        @keyframes drawerIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </PageWrapper>
  );
}

// ─── profile card ─────────────────────────────────────────────────────────────

const ProfileCard: React.FC<{
  profile: BudgetProfile;
  isDefault: boolean;
  employeeCount: number;
  settingDefault: boolean;
  onEdit: () => void;
  onAssign: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
}> = ({ profile, isDefault, employeeCount, settingDefault, onEdit, onAssign, onSetDefault, onDelete }) => {
  const { t } = useTranslation("settings");
  return (
    <Card variant="normal" className="group">
      <Card.Header>
        <div className="flex items-start justify-between gap-3">
          <div>
            {isDefault && (
              <div className="flex items-center gap-1.5 mb-1.5">
                <Star size={10} fill="#f59e0b" className="text-amber-500" />
                <span className="text-[9px] font-mono font-bold uppercase tracking-[0.14em] text-amber-700">{t("defaultProfile")}</span>
              </div>
            )}
            <Heading level={3}>{profile.name}</Heading>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0">
            <Button variant="ghost" size="icon" title={t("edit")} onClick={e => { e.stopPropagation(); onEdit(); }}>
              <Edit2 size={13} />
            </Button>
            <Button variant="ghost" size="icon" title={t("assignAgents")} onClick={e => { e.stopPropagation(); onAssign(); }}>
              <UserCheck size={13} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={isDefault ? t("defaultProfile") : t("setDefault")}
              onClick={e => { e.stopPropagation(); onSetDefault(); }}
              disabled={settingDefault || isDefault}
              className={isDefault ? "text-amber-500" : ""}
            >
              {settingDefault ? <Loader2 size={12} className="animate-spin" /> : <Star size={13} fill={isDefault ? "currentColor" : "none"} />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={t("delete")}
              onClick={e => { e.stopPropagation(); onDelete(); }}
              className="hover:text-[var(--accent-crimson)] hover:bg-[var(--primary-soft)]"
            >
              <Trash2 size={13} />
            </Button>
          </div>
        </div>
      </Card.Header>

      <Card.Content>
        <Stack gap={16}>
          <div className="grid grid-cols-3 gap-3 pb-4 border-b border-[var(--border)]">
            <RateCell label={t("mission")}   value={`${fmt(profile.mission_fee)} DA`}   sub={profile.mission_per_night   ? t("perNight") : t("perDay")} color="#3b82f6" money />
            <RateCell label={t("transport")} value={`${fmt(profile.transport_fee)} DA`} sub={profile.transport_per_night ? t("perNight") : t("perDay")} color="#10b981" money />
            <RateCell label={t("maxDays")} value={String(profile.max_days)} sub={t("days")} color="#f59e0b" />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <Users size={12} />
              <span className="text-[11px] font-mono font-bold">{employeeCount} agent{employeeCount !== 1 ? "s" : ""}</span>
            </div>
            <div className="flex gap-1.5">
              {profile.mission_per_night && (
                <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider bg-blue-50 text-blue-500 border border-blue-200">
                  {t("missionPerNight")}
                </span>
              )}
              {profile.transport_per_night && (
                <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider bg-blue-50 text-blue-500 border border-blue-200">
                  {t("transportPerNight")}
                </span>
              )}
            </div>
          </div>
        </Stack>
      </Card.Content>
    </Card>
  );
};

// ─── drawer overlay ───────────────────────────────────────────────────────────

const DrawerOverlay: React.FC<{ onClose: () => void; children: React.ReactNode }> = ({ onClose, children }) => (
  <>
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm"
      style={{ animation: "backdropIn 200ms ease-out" }}
    />
    <div
      className="fixed top-0 right-0 bottom-0 z-50 flex flex-col"
      style={{
        width: "min(560px, 94vw)",
        background: "var(--bg-card)",
        borderLeft: "1px solid var(--border)",
        boxShadow: "-20px 0 80px rgba(0,0,0,0.12)",
        animation: "drawerIn 300ms cubic-bezier(0.22,1,0.36,1)",
      }}
    >
      {children}
    </div>
  </>
);

// ─── profile drawer (create / edit) ──────────────────────────────────────────

const ProfileDrawer: React.FC<{
  mode: "create" | "edit";
  initial: ProfileForm;
  profileId?: number;
  isDefault: boolean;
  defaultConfig?: { id?: number; key: string; value: string };
  employees: Employee[];
  subDepartments: string[];
  onClose: () => void;
  onSaved: () => void;
  onDelete?: () => void;
}> = ({ mode, initial, profileId, isDefault, defaultConfig, employees, subDepartments, onClose, onSaved, onDelete }) => {
  const { t } = useTranslation("settings");
  const [form, setForm] = useState<ProfileForm>(initial);
  const [setAsDefault, setSetAsDefault] = useState(isDefault);
  const [rules, setRules] = useState<Rule[]>(() => {
    if (mode !== "edit" || !profileId) return [];
    const assigned = employees.filter(e => e.budget_profile_id === profileId);
    if (assigned.length === 0) return [];
    const grades = [...new Set(assigned.map(e => e.grade as GradeType))];
    const allGrades: GradeType[] = ["cadre", "maitrise", "execution"];
    if (grades.length === allGrades.length) {
      return [{ _id: uid(), type: "all" as RuleType, subDepartment: "", grades: [], employeeId: null }];
    }
    return [{ _id: uid(), type: "grade" as RuleType, subDepartment: "", grades, employeeId: null }];
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = form.name.trim().length > 0 &&
    parseFloat(form.mission_fee) >= 0 &&
    parseFloat(form.transport_fee) >= 0 &&
    parseInt(form.max_days) > 0;

  async function save() {
    if (!isValid) { setError(t("fillRequired")); return; }
    setSaving(true);
    setError(null);
    try {
      const data = profileFromForm(form);
      let savedProfile: BudgetProfile;
      if (mode === "create") {
        savedProfile = await api.budgetProfiles.create(data);
      } else {
        savedProfile = await api.budgetProfiles.update(profileId!, data);
      }
      if (setAsDefault) {
        if (defaultConfig?.id) {
          await api.configurations.update(defaultConfig.id, { key: DEFAULT_CFG_KEY, value: String(savedProfile.id) });
        } else {
          await api.configurations.create({ key: DEFAULT_CFG_KEY, value: String(savedProfile.id) });
        }
      } else if (isDefault && !setAsDefault && defaultConfig?.id) {
        await api.configurations.delete(defaultConfig.id);
      }
      if (rules.length > 0) {
        const matched = evaluateRules(rules, employees);
        const matchedIds = new Set(matched.map(e => e.id));
        await Promise.all(matched.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: savedProfile.id })));
        // Remove the profile from employees who are currently assigned but no longer match the rules
        const toUnassign = employees.filter(e => e.id && e.budget_profile_id === savedProfile.id && !matchedIds.has(e.id));
        await Promise.all(toUnassign.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: undefined })));
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
      setSaving(false);
    }
  }

  return (
    <DrawerOverlay onClose={onClose}>
      <div className="px-8 py-7 border-b border-[var(--border)] flex items-start justify-between flex-shrink-0">
        <div>
          <Text variant="small" className="text-[var(--accent-crimson)] mb-1">
            {mode === "create" ? t("newProfile") : t("editProfile")}
          </Text>
          <Heading level={3}>{mode === "create" ? t("createProfile") : form.name || "Profil"}</Heading>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X size={16} /></Button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-8">
          <Stack gap={28}>

            <Stack gap={16}>
              <SectionLabel>{t("profileInfo")}</SectionLabel>
              <FormGroup label={t("profileName")}>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="ex. Cadre mission lointaine"
                  autoFocus
                />
              </FormGroup>
              <div className="grid grid-cols-2 gap-4">
                <FormGroup label={t("missionFee")}>
                  <Input
                    type="number"
                    value={form.mission_fee}
                    onChange={e => setForm(f => ({ ...f, mission_fee: e.target.value }))}
                    placeholder="0"
                    min={0}
                  />
                </FormGroup>
                <FormGroup label={t("transportFee")}>
                  <Input
                    type="number"
                    value={form.transport_fee}
                    onChange={e => setForm(f => ({ ...f, transport_fee: e.target.value }))}
                    placeholder="0"
                    min={0}
                  />
                </FormGroup>
              </div>
              <FormGroup label={t("maxDaysLabel")}>
                <Input
                  type="number"
                  value={form.max_days}
                  onChange={e => setForm(f => ({ ...f, max_days: e.target.value }))}
                  placeholder="30"
                  min={1}
                />
              </FormGroup>
              <div className="grid grid-cols-2 gap-3">
                <BoolToggle label={t("missionPerNight")} checked={form.mission_per_night} onChange={v => setForm(f => ({ ...f, mission_per_night: v }))} />
                <BoolToggle label={t("transportPerNight")} checked={form.transport_per_night} onChange={v => setForm(f => ({ ...f, transport_per_night: v }))} />
              </div>
              <BoolToggle
                label={t("setDefaultLabel")}
                sub={t("setDefaultSub")}
                checked={setAsDefault}
                onChange={v => { setSetAsDefault(v); if (v) setRules([]); }}
              />
            </Stack>

            {!setAsDefault && (
              <Stack gap={16}>
                <SectionLabel>{t("assignToAgents")} {mode === "create" ? t("optional") : ""}</SectionLabel>
                <Text variant="muted">{t("rulesCumulative")}</Text>
                <RuleBuilder rules={rules} setRules={setRules} employees={employees} subDepartments={subDepartments} />
              </Stack>
            )}

            {error && (
              <div className="px-4 py-3 rounded-[var(--radius-md)] bg-[var(--primary-soft)] border border-[var(--accent-crimson)]/20">
                <Text className="text-[var(--accent-crimson)] text-[12px]">{error}</Text>
              </div>
            )}

          </Stack>
        </div>
      </div>

      <div className="px-8 py-5 border-t border-[var(--border)] flex items-center gap-3 flex-shrink-0">
        {mode === "edit" && onDelete && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 size={13} />}
            onClick={onDelete}
            className="mr-auto hover:text-[var(--accent-crimson)] hover:bg-[var(--primary-soft)]"
          >
            {t("delete")}
          </Button>
        )}
        <Button variant="secondary" size="md" onClick={onClose}>{t("cancel")}</Button>
        <Button
          variant="primary"
          size="md"
          leftIcon={saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          onClick={save}
          disabled={saving || !isValid}
        >
          {mode === "create" ? t("createProfile") : t("save")}
        </Button>
      </div>
    </DrawerOverlay>
  );
};

// ─── assign drawer ────────────────────────────────────────────────────────────

const AssignDrawer: React.FC<{
  profile: BudgetProfile;
  employees: Employee[];
  subDepartments: string[];
  onClose: () => void;
  onSaved: () => void;
}> = ({ profile, employees, subDepartments, onClose, onSaved }) => {
  const { t } = useTranslation("settings");
  const [rules, setRules] = useState<Rule[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matched = useMemo(() => evaluateRules(rules, employees), [rules, employees]);

  async function apply() {
    if (matched.length === 0) { setError(t("noAgentFound")); return; }
    setSaving(true);
    setError(null);
    try {
      await Promise.all(matched.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: profile.id })));
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
      setSaving(false);
    }
  }

  return (
    <DrawerOverlay onClose={onClose}>
      <div className="px-8 py-7 border-b border-[var(--border)] flex items-start justify-between flex-shrink-0">
        <div>
          <Text variant="small" className="text-[var(--accent-crimson)] mb-1">{t("assignAgents")} · {profile.name}</Text>
          <Heading level={3}>{t("assignRules")}</Heading>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X size={16} /></Button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-8">
          <Stack gap={24}>
            <div className="grid grid-cols-3 gap-3 p-4 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-elevated)]">
              <RateCell label={t("mission")}   value={`${fmt(profile.mission_fee)} DA`}   sub={profile.mission_per_night   ? t("perNight") : t("perDay")} color="#3b82f6" money />
              <RateCell label={t("transport")} value={`${fmt(profile.transport_fee)} DA`} sub={profile.transport_per_night ? t("perNight") : t("perDay")} color="#10b981" money />
              <RateCell label={t("maxDays")} value={String(profile.max_days)} sub={t("days")} color="#f59e0b" />
            </div>

            <Stack gap={16}>
              <SectionLabel>{t("defineRules")}</SectionLabel>
              <Text variant="muted">{t("rulesUnionHint")}</Text>
              <RuleBuilder rules={rules} setRules={setRules} employees={employees} subDepartments={subDepartments} />
            </Stack>

            {error && (
              <div className="px-4 py-3 rounded-[var(--radius-md)] bg-[var(--primary-soft)] border border-[var(--accent-crimson)]/20">
                <Text className="text-[var(--accent-crimson)] text-[12px]">{error}</Text>
              </div>
            )}
          </Stack>
        </div>
      </div>

      <div className="px-8 py-5 border-t border-[var(--border)] flex items-center justify-end gap-3 flex-shrink-0">
        <Button variant="secondary" size="md" onClick={onClose}>{t("cancel")}</Button>
        <Button
          variant="primary"
          size="md"
          leftIcon={saving ? <Loader2 size={14} className="animate-spin" /> : <UserCheck size={14} />}
          onClick={apply}
          disabled={saving || matched.length === 0}
        >
          {matched.length === 1
            ? t("applyToCountSingle").replace("{count}", String(matched.length))
            : t("applyToCount").replace("{count}", String(matched.length))}
        </Button>
      </div>
    </DrawerOverlay>
  );
};

// ─── rule builder ─────────────────────────────────────────────────────────────

const RuleBuilder: React.FC<{
  rules: Rule[];
  setRules: React.Dispatch<React.SetStateAction<Rule[]>>;
  employees: Employee[];
  subDepartments: string[];
}> = ({ rules, setRules, employees, subDepartments }) => {
  const { t } = useTranslation("settings");
  const matched = useMemo(() => evaluateRules(rules, employees), [rules, employees]);

  function addRule() { setRules(r => [...r, emptyRule()]); }
  function removeRule(id: string) { setRules(r => r.filter(x => x._id !== id)); }
  function updateRule(id: string, patch: Partial<Rule>) {
    setRules(r => r.map(x => x._id === id ? { ...x, ...patch } : x));
  }

  return (
    <Stack gap={10}>
      {rules.length === 0 && (
        <div className="p-5 text-center border border-dashed border-[var(--border)] rounded-[var(--radius-md)]">
          <Text variant="muted">{t("noRuleHint")}</Text>
        </div>
      )}

      {rules.map(rule => (
        <RuleRow
          key={rule._id}
          rule={rule}
          subDepartments={subDepartments}
          employees={employees}
          onChange={patch => updateRule(rule._id, patch)}
          onRemove={() => removeRule(rule._id)}
        />
      ))}

      <Button
        variant="ghost"
        size="sm"
        leftIcon={<Plus size={13} />}
        onClick={addRule}
        className="border border-dashed border-[var(--border)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)] w-full justify-start"
      >
        {t("addRule")}
      </Button>

      {rules.length > 0 && (
        <div className={`p-4 rounded-[var(--radius-md)] border ${
          matched.length > 0
            ? "border-green-200 bg-green-50/50"
            : "border-[var(--border)] bg-[var(--bg-elevated)]"
        }`}>
          <Text variant="small" className={matched.length > 0 ? "text-green-700" : "text-[var(--text-muted)]"}>
            {matched.length === 1
              ? t("agentsMatchingSingle").replace("{count}", String(matched.length))
              : t("agentsMatching").replace("{count}", String(matched.length))}
          </Text>
          {matched.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {matched.slice(0, 12).map(e => {
                const cfg = GRADE_CFG[e.grade as keyof typeof GRADE_CFG];
                return (
                  <div
                    key={e.id}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                    style={{ background: cfg?.bg ?? "#f3f4f6", border: `1px solid ${cfg?.border ?? "var(--border)"}` }}
                  >
                    <div
                      className="w-4 h-4 rounded-full flex items-center justify-center text-white flex-shrink-0"
                      style={{ background: cfg?.color ?? "var(--text-muted)", fontSize: 8, fontWeight: 800 }}
                    >
                      {e.name.charAt(0)}
                    </div>
                    <Text weight={600} className="text-[11px]">{e.name}</Text>
                  </div>
                );
              })}
              {matched.length > 12 && (
                <div className="flex items-center px-2.5 py-1 rounded-full border border-[var(--border)]">
                  <Text variant="muted" className="text-[11px]">{t("andOthers").replace("{count}", String(matched.length - 12))}</Text>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Stack>
  );
};

// ─── rule row ─────────────────────────────────────────────────────────────────

const RuleRow: React.FC<{
  rule: Rule;
  subDepartments: string[];
  employees: Employee[];
  onChange: (patch: Partial<Rule>) => void;
  onRemove: () => void;
}> = ({ rule, subDepartments, employees, onChange, onRemove }) => {
  const { t } = useTranslation("settings");
  const [empSearch, setEmpSearch] = useState("");
  const [empDropOpen, setEmpDropOpen] = useState(false);
  const empRef = useRef<HTMLDivElement>(null);

  const filteredEmps = useMemo(
    () => employees.filter(e => normalize(e.name).includes(normalize(empSearch))).slice(0, 8),
    [employees, empSearch],
  );
  const selectedEmp = useMemo(() => employees.find(e => e.id === rule.employeeId), [employees, rule.employeeId]);

  const needsSubDept = rule.type === "sub_department" || rule.type === "sub_department_grade";
  const needsGrade   = rule.type === "grade" || rule.type === "sub_department_grade";
  const needsEmployee = rule.type === "employee";

  const RULE_LABELS: Record<RuleType, string> = {
    all: t("ruleAll"),
    sub_department: t("ruleSubDept"),
    grade: t("ruleGrade"),
    sub_department_grade: t("ruleSubDeptGrade"),
    employee: t("ruleEmployee"),
  };

  useEffect(() => {
    if (!empDropOpen) return;
    const handler = (e: MouseEvent) => {
      if (empRef.current && !empRef.current.contains(e.target as Node)) setEmpDropOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [empDropOpen]);

  return (
    <div className="flex items-start gap-2 p-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-card)]">
      <div className="w-7 h-7 rounded-lg flex-shrink-0 mt-0.5 bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)]">
        {rule.type === "all"                                                    && <Users size={12} />}
        {(rule.type === "sub_department" || rule.type === "sub_department_grade") && <Building2 size={12} />}
        {rule.type === "grade"                                                  && <Shield size={12} />}
        {rule.type === "employee"                                               && <UserCheck size={12} />}
      </div>

      <div className="flex-1 flex flex-wrap gap-2 items-center min-w-0">
        <CompactSelect
          value={rule.type}
          onChange={v => onChange({ type: v as RuleType, subDepartment: "", grades: [], employeeId: null })}
          options={(Object.entries(RULE_LABELS) as [RuleType, string][]).map(([k, l]) => ({ value: k, label: l }))}
        />

        {needsSubDept && (
          <CompactSelect
            value={rule.subDepartment}
            onChange={v => onChange({ subDepartment: v })}
            placeholder={t("subDeptPlaceholder")}
            emptyLabel={t("noOption")}
            options={subDepartments.map(s => ({ value: s, label: s }))}
          />
        )}

        {needsGrade && (
          <div className="flex gap-1.5">
            {(["cadre", "maitrise", "execution"] as const).map(g => {
              const cfg = GRADE_CFG[g];
              const active = rule.grades.includes(g);
              const label = g === "cadre" ? t("cadre") : g === "maitrise" ? t("maitrise") : t("execution");
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ grades: active ? rule.grades.filter(x => x !== g) : [...rule.grades, g] })}
                  className="px-2.5 py-1 h-8 rounded-lg text-[11px] font-bold transition-all duration-150 cursor-pointer"
                  style={{
                    border: `1px solid ${active ? cfg.border : "var(--border)"}`,
                    background: active ? cfg.bg : "transparent",
                    color: active ? cfg.color : "var(--text-muted)",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {needsEmployee && (
          <div ref={empRef} className="relative">
            <button
              type="button"
              onClick={() => setEmpDropOpen(o => !o)}
              className={`flex items-center gap-2 px-3 h-8 rounded-lg border transition-all duration-200 min-w-[180px] cursor-pointer text-[12px] font-bold ${
                empDropOpen
                  ? "border-[var(--accent-crimson)] ring-4 ring-[var(--primary-soft)] bg-[var(--bg-card)]"
                  : "border-[var(--border)] bg-[var(--bg-sidebar)]"
              }`}
            >
              <Search size={11} className="text-[var(--text-muted)] flex-shrink-0" />
              {selectedEmp
                ? <span className="text-[var(--text-main)]">{selectedEmp.name}</span>
                : <span className="text-[var(--text-muted)] font-normal">{t("searchAgentPlaceholder")}</span>
              }
            </button>
            {empDropOpen && (
              <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-[200] bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] overflow-hidden">
                <div className="p-2 border-b border-[var(--border)]">
                  <Input
                    autoFocus
                    value={empSearch}
                    onChange={e => setEmpSearch(e.target.value)}
                    placeholder={t("agentNamePlaceholder")}
                    className="h-8 text-[12px]"
                  />
                </div>
                <div className="max-h-[200px] overflow-y-auto custom-scrollbar p-1">
                  {filteredEmps.map(e => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => { onChange({ employeeId: e.id }); setEmpDropOpen(false); setEmpSearch(""); }}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left cursor-pointer transition-colors duration-100 ${
                        rule.employeeId === e.id
                          ? "bg-[var(--primary-soft)] text-[var(--accent-crimson)]"
                          : "text-[var(--text-main)] hover:bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <div
                        className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center font-bold"
                        style={{
                          background: GRADE_CFG[e.grade as keyof typeof GRADE_CFG]?.bg ?? "#f3f4f6",
                          color: GRADE_CFG[e.grade as keyof typeof GRADE_CFG]?.color ?? "var(--text-muted)",
                          fontSize: 9,
                        }}
                      >
                        {e.name.charAt(0)}
                      </div>
                      <Text className="text-[12px] flex-1">{e.name}</Text>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] ml-auto">{e.sub_department ?? ""}</span>
                    </button>
                  ))}
                  {filteredEmps.length === 0 && (
                    <div className="py-3 text-center">
                      <Text variant="muted" className="text-[12px]">{t("noAgentFound")}</Text>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={onRemove}
        className="flex-shrink-0 mt-0.5 hover:text-[var(--accent-crimson)] hover:bg-[var(--primary-soft)]"
      >
        <X size={12} />
      </Button>
    </div>
  );
};

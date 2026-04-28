import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  X, Trash2, Edit2, Users, Star, Loader2,
  Building2, UserCheck, Check, Search,
  Shield, Zap, Info, Plus, Layers, ChevronDown,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import BlankPage from "../../components/ui/BlankPage";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import type { BudgetProfile, Employee } from "@hify/shared";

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
  cadre:     { label: "Cadre",     color: "#3b82f6", bg: "#dbeafe", border: "#93c5fd" },
  maitrise:  { label: "Maîtrise",  color: "#10b981", bg: "#d1fae5", border: "#6ee7b7" },
  execution: { label: "Exécution", color: "#f59e0b", bg: "#fef3c7", border: "#fcd34d" },
} as const;

const RULE_LABELS: Record<RuleType, string> = {
  all: "Tous les agents",
  sub_department: "Sous-direction entière",
  grade: "Grade (toutes directions)",
  sub_department_grade: "Sous-direction + grade",
  employee: "Agent spécifique",
};

// ─── main page ────────────────────────────────────────────────────────────────

export default function BudgetProfiles() {
  const qc = useQueryClient();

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

  const [createOpen, setCreateOpen] = useState(false);
  const [editProfile, setEditProfile] = useState<BudgetProfile | null>(null);
  const [assignProfile, setAssignProfile] = useState<BudgetProfile | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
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
      await Promise.all(
        unassigned.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: defaultProfileId }))
      );
      qc.invalidateQueries({ queryKey: ["employees"] });
    } finally {
      setApplyingDefault(false);
    }
  }

  async function deleteProfile(id: number) {
    // Clear employees who have this profile
    const affected = employees.filter(e => e.budget_profile_id === id);
    await Promise.all(affected.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: undefined })));
    // Remove default config if it points here
    if (defaultConfig?.id && defaultProfileId === id) {
      await api.configurations.delete(defaultConfig.id);
    }
    await api.budgetProfiles.delete(id);
    qc.invalidateQueries({ queryKey: ["budget-profiles"] });
    qc.invalidateQueries({ queryKey: ["employees"] });
    qc.invalidateQueries({ queryKey: ["configurations"] });
    setDeletingId(null);
  }

  if (l1 || l2) {
    return (
      <div style={{ height: "60vh", display: "flex", alignItems: "center", justifyContent: "center", gap: 14, flexDirection: "column" }}>
        <Loader2 className="animate-spin" size={28} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted }}>Chargement…</span>
      </div>
    );
  }

  return (
    <BlankPage eyebrow="Settings · Finance" title="Budget Profiles" subtitle="Définissez les barèmes de remboursement et assignez-les aux agents par règle.">
      {/* ── stats strip ──────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 16, marginBottom: 40 }}>
        <StatPill icon={<Layers size={13} />} label="Profils" value={profiles.length} />
        <StatPill icon={<UserCheck size={13} />} label="Agents assignés" value={employees.filter(e => e.budget_profile_id).length} />
        <StatPill
          icon={<Info size={13} />}
          label="Sans profil"
          value={unassignedCount}
          accent={unassignedCount > 0 ? "#f59e0b" : undefined}
        />
      </div>

      {/* ── default profile banner ───────────────────────────────────────── */}
      {defaultProfileId && (() => {
        const def = profiles.find(p => p.id === defaultProfileId);
        return def ? (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "16px 24px", borderRadius: 16, marginBottom: 32,
            background: "linear-gradient(135deg, #fef9eb 0%, #fffbeb 100%)",
            border: "1px solid #fcd34d",
            boxShadow: "0 2px 12px rgba(245,158,11,0.1)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Star size={16} style={{ color: "#f59e0b" }} fill="#f59e0b" />
              </div>
              <div>
                <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: "#92400e", marginBottom: 2 }}>
                  Profil par défaut
                </div>
                <div style={{ fontFamily: serif, fontSize: 17, color: "#78350f" }}>{def.name}</div>
              </div>
            </div>
            {unassignedCount > 0 && (
              <button
                onClick={applyDefaultToUnassigned}
                disabled={applyingDefault}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "9px 18px", borderRadius: 10,
                  background: "#f59e0b", color: "#fff", border: "none",
                  cursor: applyingDefault ? "not-allowed" : "pointer",
                  fontFamily: mono, fontSize: 10, fontWeight: 800,
                  textTransform: "uppercase", letterSpacing: "0.1em",
                  opacity: applyingDefault ? 0.7 : 1, transition: "opacity 150ms",
                }}
              >
                {applyingDefault ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
                Appliquer aux {unassignedCount} agents sans profil
              </button>
            )}
          </div>
        ) : null;
      })()}

      {/* ── profile grid ─────────────────────────────────────────────────── */}
      {profiles.length === 0 ? (
        <div style={{
          padding: "80px 40px", textAlign: "center",
          border: `1px dashed ${T.border}`, borderRadius: 20,
          background: T.surface,
        }}>
          <Layers size={40} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 16px" }} />
          <h3 style={{ fontFamily: serif, fontSize: 22, color: T.muted, margin: 0 }}>Aucun profil défini</h3>
          <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Créez votre premier profil budgétaire.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 20 }}>
          {profiles.map(p => (
            <ProfileCard
              key={p.id}
              profile={p}
              isDefault={p.id === defaultProfileId}
              employeeCount={employeeCountByProfile.get(p.id!) ?? 0}
              settingDefault={settingDefaultId === p.id}
              confirmingDelete={deletingId === p.id}
              onEdit={() => setEditProfile(p)}
              onAssign={() => setAssignProfile(p)}
              onSetDefault={() => setDefault(p)}
              onDelete={() => setDeletingId(p.id!)}
              onCancelDelete={() => setDeletingId(null)}
              onConfirmDelete={() => deleteProfile(p.id!)}
            />
          ))}
        </div>
      )}

      {/* ── FAB ──────────────────────────────────────────────────────────── */}
      <div style={{ position: "fixed", bottom: 40, right: 40, zIndex: 30 }}>
        <PlusRotateButton
          ariaLabel="Nouveau profil"
          onClick={() => setCreateOpen(true)}
          style={{ width: 56, height: 56, borderRadius: 999 }}
        />
      </div>

      {/* ── panels ───────────────────────────────────────────────────────── */}
      {(createOpen || editProfile) && (
        <ProfilePanel
          mode={editProfile ? "edit" : "create"}
          initial={editProfile ? formFromProfile(editProfile) : emptyForm()}
          profileId={editProfile?.id}
          isDefault={editProfile?.id === defaultProfileId}
          defaultConfig={defaultConfig}
          employees={employees}
          subDepartments={subDepartments}
          profiles={profiles}
          onClose={() => { setCreateOpen(false); setEditProfile(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["budget-profiles"] });
            qc.invalidateQueries({ queryKey: ["employees"] });
            qc.invalidateQueries({ queryKey: ["configurations"] });
            setCreateOpen(false);
            setEditProfile(null);
          }}
          onDelete={editProfile ? async () => {
            await deleteProfile(editProfile.id!);
            setEditProfile(null);
          } : undefined}
        />
      )}

      {assignProfile && (
        <AssignPanel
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

      <style>{`
        @keyframes panelIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes backdropIn { from { opacity: 0; } to { opacity: 1; } }
        .bp-card:hover .bp-card-actions { opacity: 1 !important; }
      `}</style>
    </BlankPage>
  );
}

// ─── profile card ─────────────────────────────────────────────────────────────

const ProfileCard: React.FC<{
  profile: BudgetProfile;
  isDefault: boolean;
  employeeCount: number;
  settingDefault: boolean;
  confirmingDelete: boolean;
  onEdit: () => void;
  onAssign: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}> = ({ profile, isDefault, employeeCount, settingDefault, confirmingDelete, onEdit, onAssign, onSetDefault, onDelete, onCancelDelete, onConfirmDelete }) => (
  <div className="bp-card" style={{
    background: T.surface, border: `1px solid ${isDefault ? "#fcd34d" : T.border}`,
    borderRadius: 20, overflow: "hidden",
    boxShadow: isDefault ? "0 4px 20px rgba(245,158,11,0.1)" : "0 2px 12px rgba(0,0,0,0.03)",
    transition: "box-shadow 200ms, border-color 200ms",
    position: "relative",
  }}>
    {/* header strip */}
    <div style={{
      padding: "20px 24px 16px",
      borderBottom: `1px solid ${T.border}`,
      background: isDefault ? "linear-gradient(135deg,#fefce8,#fffbeb)" : "transparent",
      display: "flex", alignItems: "flex-start", justifyContent: "space-between",
    }}>
      <div>
        {isDefault && (
          <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
            <Star size={11} fill="#f59e0b" style={{ color: "#f59e0b" }} />
            <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: "#92400e" }}>Par défaut</span>
          </div>
        )}
        <h3 style={{ fontFamily: serif, fontSize: 20, fontWeight: 400, margin: 0, color: T.ink }}>{profile.name}</h3>
      </div>
      <div className="bp-card-actions" style={{ display: "flex", gap: 6, opacity: 0, transition: "opacity 180ms" }}>
        <IconBtn title="Modifier" onClick={onEdit}><Edit2 size={13} /></IconBtn>
        <IconBtn title="Assigner des agents" onClick={onAssign}><UserCheck size={13} /></IconBtn>
        <IconBtn
          title={isDefault ? "Profil par défaut" : "Définir par défaut"}
          onClick={onSetDefault}
          accent={isDefault ? "#f59e0b" : undefined}
          disabled={settingDefault || isDefault}
        >
          {settingDefault ? <Loader2 size={12} className="animate-spin" /> : <Star size={13} fill={isDefault ? "#f59e0b" : "none"} />}
        </IconBtn>
        <IconBtn title="Supprimer" onClick={onDelete} danger><Trash2 size={13} /></IconBtn>
      </div>
    </div>

    {/* rates */}
    <div style={{ padding: "16px 24px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, borderBottom: `1px solid ${T.border}` }}>
      <RateCell label="Mission" value={`${fmt(profile.mission_fee)} DA`} sub={profile.mission_per_night ? "/ nuit" : "/ jour"} color="#3b82f6" />
      <RateCell label="Transport" value={`${fmt(profile.transport_fee)} DA`} sub={profile.transport_per_night ? "/ nuit" : "/ jour"} color="#10b981" />
      <RateCell label="Max jours" value={String(profile.max_days)} sub="jours" color="#f59e0b" />
    </div>

    {/* footer */}
    <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: T.muted }}>
        <Users size={13} />
        <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700 }}>{employeeCount} agent{employeeCount !== 1 ? "s" : ""}</span>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        {profile.mission_per_night && <ToggleChip label="Mission/nuit" />}
        {profile.transport_per_night && <ToggleChip label="Transport/nuit" />}
      </div>
    </div>

    {/* delete confirm overlay */}
    {confirmingDelete && (
      <div style={{
        position: "absolute", inset: 0, background: "rgba(255,255,255,0.96)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 16, borderRadius: 20, padding: 32,
      }}>
        <div style={{ fontFamily: sans, fontSize: 14, color: T.ink, textAlign: "center", fontWeight: 600 }}>
          Supprimer «{profile.name}»&nbsp;?
        </div>
        <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, textAlign: "center" }}>
          Les agents assignés seront désassignés de ce profil.
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancelDelete} style={ghostBtn}>Annuler</button>
          <button onClick={onConfirmDelete} style={{ ...ghostBtn, background: "#fef2f2", color: "#ef4444", borderColor: "#fecaca" }}>
            <Trash2 size={12} /> Supprimer
          </button>
        </div>
      </div>
    )}
  </div>
);

// ─── create / edit panel ──────────────────────────────────────────────────────

const ProfilePanel: React.FC<{
  mode: "create" | "edit";
  initial: ProfileForm;
  profileId?: number;
  isDefault: boolean;
  defaultConfig?: { id?: number; key: string; value: string };
  employees: Employee[];
  subDepartments: string[];
  profiles: BudgetProfile[];
  onClose: () => void;
  onSaved: () => void;
  onDelete?: () => Promise<void>;
}> = ({ mode, initial, profileId, isDefault, defaultConfig, employees, subDepartments, profiles, onClose, onSaved, onDelete }) => {
  const [form, setForm] = useState<ProfileForm>(initial);
  const [setAsDefault, setSetAsDefault] = useState(isDefault);
  const [rules, setRules] = useState<Rule[]>([]);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = form.name.trim().length > 0 &&
    parseFloat(form.mission_fee) >= 0 &&
    parseFloat(form.transport_fee) >= 0 &&
    parseInt(form.max_days) > 0;

  async function save() {
    if (!isValid) { setError("Veuillez remplir tous les champs obligatoires."); return; }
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

      // Set as default
      if (setAsDefault) {
        if (defaultConfig?.id) {
          await api.configurations.update(defaultConfig.id, { key: DEFAULT_CFG_KEY, value: String(savedProfile.id) });
        } else {
          await api.configurations.create({ key: DEFAULT_CFG_KEY, value: String(savedProfile.id) });
        }
      } else if (isDefault && !setAsDefault && defaultConfig?.id) {
        // Remove default
        await api.configurations.delete(defaultConfig.id);
      }

      // Apply assignment rules
      if (rules.length > 0) {
        const matched = evaluateRules(rules, employees);
        await Promise.all(
          matched.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: savedProfile.id }))
        );
      }

      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de la sauvegarde.");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Overlay onClose={onClose}>
      {/* header */}
      <PanelHeader
        eyebrow={mode === "create" ? "Nouveau profil" : "Modifier le profil"}
        title={mode === "create" ? "Créer un profil" : form.name || "Profil"}
        onClose={onClose}
      />

      <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 28, flex: 1, overflowY: "auto" }}>
        {/* ── profile fields ──────────────────────────────────────────────── */}
        <Section title="Informations du profil">
          <FancyInput label="Nom du profil *" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="ex. Cadre mission lointaine" />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <FancyInput label="Frais mission (DA) *" type="number" value={form.mission_fee} onChange={v => setForm(f => ({ ...f, mission_fee: v }))} placeholder="0" />
            <FancyInput label="Frais transport (DA) *" type="number" value={form.transport_fee} onChange={v => setForm(f => ({ ...f, transport_fee: v }))} placeholder="0" />
          </div>

          <FancyInput label="Nombre max de jours *" type="number" value={form.max_days} onChange={v => setForm(f => ({ ...f, max_days: v }))} placeholder="30" />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Toggle label="Mission par nuit" checked={form.mission_per_night} onChange={v => setForm(f => ({ ...f, mission_per_night: v }))} />
            <Toggle label="Transport par nuit" checked={form.transport_per_night} onChange={v => setForm(f => ({ ...f, transport_per_night: v }))} />
          </div>

          <Toggle
            label="Définir comme profil par défaut"
            sub="S'applique aux agents sans profil spécifique"
            checked={setAsDefault}
            onChange={setSetAsDefault}
            accent="#f59e0b"
          />
        </Section>

        {/* ── assignment rules ─────────────────────────────────────────────── */}
        <Section title={`Assigner à des agents ${mode === "create" ? "(optionnel)" : ""}`} subtitle="Les règles sont cumulatives — l'union des correspondances est assignée.">
          <RuleBuilder rules={rules} setRules={setRules} employees={employees} subDepartments={subDepartments} />
        </Section>

        {error && (
          <div style={{ padding: "10px 14px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", fontSize: 12 }}>
            {error}
          </div>
        )}
      </div>

      {/* footer */}
      <PanelFooter>
        {mode === "edit" && onDelete && (
          <div style={{ marginRight: "auto" }}>
            {confirmingDelete ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: sans, fontSize: 12, color: "#ef4444", fontWeight: 600 }}>Supprimer ?</span>
                <button
                  onClick={() => setConfirmingDelete(false)}
                  style={{ ...ghostBtn, padding: "7px 14px", fontSize: 12 }}
                >
                  Non
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "7px 14px", borderRadius: 10, border: "none",
                    background: "#ef4444", color: "#fff", cursor: deleting ? "not-allowed" : "pointer",
                    fontSize: 12, fontWeight: 600, fontFamily: sans,
                    opacity: deleting ? 0.7 : 1,
                  }}
                >
                  {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                  Oui, supprimer
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmingDelete(true)}
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "7px 14px", borderRadius: 10,
                  border: "1px solid #fecaca", background: "#fef2f2",
                  color: "#ef4444", cursor: "pointer",
                  fontSize: 12, fontWeight: 600, fontFamily: sans,
                }}
              >
                <Trash2 size={13} />
                Supprimer
              </button>
            )}
          </div>
        )}
        <button onClick={onClose} style={ghostBtn}>Annuler</button>
        <button onClick={save} disabled={saving || !isValid} style={primaryBtn(saving || !isValid)}>
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          {mode === "create" ? "Créer le profil" : "Sauvegarder"}
        </button>
      </PanelFooter>
    </Overlay>
  );
};

// ─── assign panel (existing profile) ─────────────────────────────────────────

const AssignPanel: React.FC<{
  profile: BudgetProfile;
  employees: Employee[];
  subDepartments: string[];
  onClose: () => void;
  onSaved: () => void;
}> = ({ profile, employees, subDepartments, onClose, onSaved }) => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matched = useMemo(() => evaluateRules(rules, employees), [rules, employees]);

  async function apply() {
    if (matched.length === 0) { setError("Aucun agent ne correspond aux règles définies."); return; }
    setSaving(true);
    setError(null);
    try {
      await Promise.all(matched.map(e => api.employees.update(e.id!, { ...e, budget_profile_id: profile.id })));
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'assignation.");
      setSaving(false);
    }
  }

  return (
    <Overlay onClose={onClose}>
      <PanelHeader
        eyebrow={`Assigner · ${profile.name}`}
        title="Règles d'assignation"
        onClose={onClose}
      />

      <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 24, flex: 1, overflowY: "auto" }}>
        <div style={{
          padding: "14px 18px", borderRadius: 12,
          background: "rgba(0,0,0,0.02)", border: `1px solid ${T.border}`,
          display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8,
        }}>
          <RateCell label="Mission" value={`${fmt(profile.mission_fee)} DA`} sub={profile.mission_per_night ? "/ nuit" : "/ jour"} color="#3b82f6" small />
          <RateCell label="Transport" value={`${fmt(profile.transport_fee)} DA`} sub={profile.transport_per_night ? "/ nuit" : "/ jour"} color="#10b981" small />
          <RateCell label="Max jours" value={String(profile.max_days)} sub="jours" color="#f59e0b" small />
        </div>

        <Section title="Définir les règles" subtitle="L'union de toutes les règles sera assignée à ce profil.">
          <RuleBuilder rules={rules} setRules={setRules} employees={employees} subDepartments={subDepartments} />
        </Section>

        {error && (
          <div style={{ padding: "10px 14px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", fontSize: 12 }}>
            {error}
          </div>
        )}
      </div>

      <PanelFooter>
        <button onClick={onClose} style={ghostBtn}>Annuler</button>
        <button
          onClick={apply}
          disabled={saving || matched.length === 0}
          style={primaryBtn(saving || matched.length === 0)}
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <UserCheck size={14} />}
          Appliquer à {matched.length} agent{matched.length !== 1 ? "s" : ""}
        </button>
      </PanelFooter>
    </Overlay>
  );
};

// ─── rule builder ─────────────────────────────────────────────────────────────

const RuleBuilder: React.FC<{
  rules: Rule[];
  setRules: React.Dispatch<React.SetStateAction<Rule[]>>;
  employees: Employee[];
  subDepartments: string[];
}> = ({ rules, setRules, employees, subDepartments }) => {

  const matched = useMemo(() => evaluateRules(rules, employees), [rules, employees]);

  function addRule() { setRules(r => [...r, emptyRule()]); }
  function removeRule(id: string) { setRules(r => r.filter(x => x._id !== id)); }
  function updateRule(id: string, patch: Partial<Rule>) {
    setRules(r => r.map(x => x._id === id ? { ...x, ...patch } : x));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {rules.length === 0 && (
        <div style={{
          padding: "20px", textAlign: "center",
          border: `1px dashed ${T.border}`, borderRadius: 12,
          color: T.muted, fontFamily: sans, fontSize: 13,
        }}>
          Aucune règle — le profil sera créé sans assignation automatique.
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

      <button
        onClick={addRule}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "9px 14px", borderRadius: 10,
          border: `1.5px dashed ${T.border}`, background: "transparent",
          color: T.muted, cursor: "pointer", fontSize: 12, fontWeight: 600,
          transition: "all 160ms",
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = T.primary; e.currentTarget.style.color = T.primary; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}
      >
        <Plus size={13} /> Ajouter une règle
      </button>

      {/* preview */}
      {rules.length > 0 && (
        <div style={{
          marginTop: 4, padding: "14px 16px", borderRadius: 12,
          background: matched.length > 0 ? "rgba(34,197,94,0.05)" : "rgba(0,0,0,0.02)",
          border: `1px solid ${matched.length > 0 ? "#bbf7d0" : T.border}`,
        }}>
          <div style={{
            fontFamily: mono, fontSize: 10, fontWeight: 800,
            textTransform: "uppercase", letterSpacing: "0.12em",
            color: matched.length > 0 ? "#16a34a" : T.muted,
            marginBottom: matched.length > 0 ? 10 : 0,
          }}>
            {matched.length} agent{matched.length !== 1 ? "s" : ""} correspondant{matched.length !== 1 ? "s" : ""}
          </div>
          {matched.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {matched.slice(0, 12).map(e => {
                const cfg = GRADE_CFG[e.grade as keyof typeof GRADE_CFG];
                return (
                  <div key={e.id} style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "4px 10px", borderRadius: 20,
                    background: cfg?.bg ?? "#f3f4f6",
                    border: `1px solid ${cfg?.border ?? T.border}`,
                  }}>
                    <div style={{
                      width: 18, height: 18, borderRadius: "50%",
                      background: cfg?.color ?? T.muted,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "#fff", fontSize: 9, fontWeight: 800,
                    }}>
                      {e.name.charAt(0)}
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: T.ink }}>{e.name}</span>
                  </div>
                );
              })}
              {matched.length > 12 && (
                <div style={{ display: "flex", alignItems: "center", padding: "4px 10px", borderRadius: 20, background: T.surface, border: `1px solid ${T.border}`, fontSize: 11, color: T.muted }}>
                  +{matched.length - 12} autres
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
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
  const [empSearch, setEmpSearch] = useState("");
  const [empDropOpen, setEmpDropOpen] = useState(false);
  const empRef = useRef<HTMLDivElement>(null);

  const filteredEmps = useMemo(() =>
    employees.filter(e => e.name.toLowerCase().includes(empSearch.toLowerCase())).slice(0, 8),
    [employees, empSearch]
  );

  const selectedEmp = useMemo(() => employees.find(e => e.id === rule.employeeId), [employees, rule.employeeId]);

  const needsSubDept = rule.type === "sub_department" || rule.type === "sub_department_grade";
  const needsGrade = rule.type === "grade" || rule.type === "sub_department_grade";
  const needsEmployee = rule.type === "employee";

  return (
    <div style={{
      display: "flex", alignItems: "flex-start", gap: 8,
      padding: "12px 14px", borderRadius: 12,
      background: T.surface, border: `1px solid ${T.border}`,
    }}>
      {/* type icon */}
      <div style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0, marginTop: 1,
        background: "rgba(0,0,0,0.04)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: T.muted,
      }}>
        {rule.type === "all" && <Users size={13} />}
        {(rule.type === "sub_department" || rule.type === "sub_department_grade") && <Building2 size={13} />}
        {rule.type === "grade" && <Shield size={13} />}
        {rule.type === "employee" && <UserCheck size={13} />}
      </div>

      {/* fields */}
      <div style={{ flex: 1, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {/* type selector */}
        <CustomSelect
          value={rule.type}
          onChange={v => onChange({ type: v as RuleType, subDepartment: "", grades: [], employeeId: null })}
          options={(Object.entries(RULE_LABELS) as [RuleType, string][]).map(([k, l]) => ({ value: k, label: l }))}
        />

        {needsSubDept && (
          <CustomSelect
            value={rule.subDepartment}
            onChange={v => onChange({ subDepartment: v })}
            placeholder="— Sous-direction —"
            options={subDepartments.map(s => ({ value: s, label: s }))}
          />
        )}

        {needsGrade && (
          <div style={{ display: "flex", gap: 5 }}>
            {(["cadre", "maitrise", "execution"] as const).map(g => {
              const cfg = GRADE_CFG[g];
              const active = rule.grades.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ grades: active ? rule.grades.filter(x => x !== g) : [...rule.grades, g] })}
                  style={{
                    padding: "5px 10px", borderRadius: 8,
                    border: `1px solid ${active ? cfg.border : T.border}`,
                    background: active ? cfg.bg : "transparent",
                    color: active ? cfg.color : T.muted,
                    cursor: "pointer", fontSize: 11, fontWeight: 700,
                    transition: "all 160ms",
                  }}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        )}

        {needsEmployee && (
          <div ref={empRef} style={{ position: "relative" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "6px 10px", borderRadius: 9,
              border: `1px solid ${empDropOpen ? T.primary : T.border}`,
              background: "#fff", cursor: "pointer", minWidth: 180,
              boxShadow: empDropOpen ? "0 0 0 3px rgba(228,36,28,0.08)" : "none",
            }} onClick={() => setEmpDropOpen(o => !o)}>
              <Search size={12} style={{ color: T.muted, flexShrink: 0 }} />
              {selectedEmp ? (
                <span style={{ fontSize: 12, fontWeight: 600, color: T.ink }}>{selectedEmp.name}</span>
              ) : (
                <span style={{ fontSize: 12, color: T.muted }}>Rechercher un agent…</span>
              )}
            </div>
            {empDropOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 100,
                background: "#fff", border: `1px solid ${T.border}`, borderRadius: 10,
                boxShadow: "0 8px 24px rgba(0,0,0,0.1)", overflow: "hidden",
              }}>
                <div style={{ padding: "8px 10px", borderBottom: `1px solid ${T.border}` }}>
                  <input
                    autoFocus
                    value={empSearch}
                    onChange={e => setEmpSearch(e.target.value)}
                    placeholder="Nom de l'agent…"
                    style={{
                      width: "100%", padding: "6px 8px", borderRadius: 7,
                      border: `1px solid ${T.border}`, fontFamily: sans,
                      fontSize: 12, outline: "none", boxSizing: "border-box",
                    }}
                  />
                </div>
                <div style={{ maxHeight: 200, overflowY: "auto", padding: 4 }}>
                  {filteredEmps.map(e => (
                    <button key={e.id} onClick={() => { onChange({ employeeId: e.id }); setEmpDropOpen(false); setEmpSearch(""); }}
                      style={{
                        width: "100%", padding: "7px 10px", borderRadius: 7, border: "none",
                        background: rule.employeeId === e.id ? "rgba(228,36,28,0.06)" : "transparent",
                        color: rule.employeeId === e.id ? T.primary : T.ink,
                        textAlign: "left", cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", gap: 8,
                      }}>
                      <div style={{
                        width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                        background: GRADE_CFG[e.grade as keyof typeof GRADE_CFG]?.bg ?? "#f3f4f6",
                        color: GRADE_CFG[e.grade as keyof typeof GRADE_CFG]?.color ?? T.muted,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontWeight: 800, fontSize: 9,
                      }}>{e.name.charAt(0)}</div>
                      <span>{e.name}</span>
                      <span style={{ marginLeft: "auto", fontSize: 10, color: T.muted, fontFamily: mono }}>{e.sub_department ?? ""}</span>
                    </button>
                  ))}
                  {filteredEmps.length === 0 && (
                    <div style={{ padding: "12px", textAlign: "center", color: T.muted, fontSize: 12 }}>Aucun agent trouvé</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <button onClick={onRemove} style={{
        width: 26, height: 26, borderRadius: 7, border: "none",
        background: "transparent", cursor: "pointer", color: T.muted,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0, marginTop: 1, transition: "color 150ms, background 150ms",
      }}
        onMouseEnter={e => { e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.background = "#fef2f2"; }}
        onMouseLeave={e => { e.currentTarget.style.color = T.muted; e.currentTarget.style.background = "transparent"; }}
      >
        <X size={13} />
      </button>
    </div>
  );
};

// ─── shared ui ────────────────────────────────────────────────────────────────

const Overlay: React.FC<{ onClose: () => void; children: React.ReactNode }> = ({ onClose, children }) => (
  <>
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, zIndex: 40,
      background: "rgba(0,0,0,0.25)", backdropFilter: "blur(3px)",
      animation: "backdropIn 200ms ease-out",
    }} />
    <div style={{
      position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 50,
      width: "min(560px, 94vw)", background: T.bg,
      borderLeft: `1px solid ${T.border}`,
      boxShadow: "-20px 0 80px rgba(0,0,0,0.12)",
      display: "flex", flexDirection: "column",
      animation: "panelIn 300ms cubic-bezier(0.22,1,0.36,1)",
    }}>
      {children}
    </div>
  </>
);

const PanelHeader: React.FC<{ eyebrow: string; title: string; onClose: () => void }> = ({ eyebrow, title, onClose }) => (
  <div style={{
    padding: "28px 32px 24px", borderBottom: `1px solid ${T.border}`,
    position: "sticky", top: 0, zIndex: 1, background: T.bg,
    display: "flex", alignItems: "flex-start", justifyContent: "space-between",
  }}>
    <div>
      <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: T.muted, marginBottom: 4 }}>{eyebrow}</div>
      <h3 style={{ fontFamily: serif, fontSize: 24, fontWeight: 400, margin: 0, color: T.ink }}>{title}</h3>
    </div>
    <button onClick={onClose} style={{
      width: 36, height: 36, borderRadius: 10, border: `1px solid ${T.border}`,
      background: T.surface, cursor: "pointer", display: "flex",
      alignItems: "center", justifyContent: "center", color: T.muted,
    }}>
      <X size={16} />
    </button>
  </div>
);

const PanelFooter: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{
    padding: "20px 32px", borderTop: `1px solid ${T.border}`,
    display: "flex", gap: 10, justifyContent: "flex-end", flexShrink: 0,
  }}>
    {children}
  </div>
);

const Section: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <div>
      <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted }}>{title}</div>
      {subtitle && <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, marginTop: 4 }}>{subtitle}</div>}
    </div>
    {children}
  </div>
);

const FancyInput: React.FC<{
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string;
}> = ({ label, value, onChange, type = "text", placeholder }) => (
  <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: T.muted }}>{label}</span>
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      min={type === "number" ? 0 : undefined}
      style={{
        padding: "10px 13px", borderRadius: 10, border: `1px solid ${T.border}`,
        fontFamily: sans, fontSize: 14, color: T.ink, background: "#fff",
        outline: "none", boxSizing: "border-box", width: "100%",
        transition: "border-color 150ms",
      }}
      onFocus={e => e.target.style.borderColor = T.primary}
      onBlur={e => e.target.style.borderColor = T.border}
    />
  </label>
);

const Toggle: React.FC<{
  label: string; sub?: string; checked: boolean;
  onChange: (v: boolean) => void; accent?: string;
}> = ({ label, sub, checked, onChange, accent }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "10px 14px", borderRadius: 10,
      border: `1px solid ${checked ? (accent ?? T.primary) + "44" : T.border}`,
      background: checked ? (accent ?? T.primary) + "08" : T.surface,
      cursor: "pointer", textAlign: "left", width: "100%",
      transition: "all 200ms",
    }}
  >
    <div style={{
      width: 36, height: 20, borderRadius: 10, flexShrink: 0,
      background: checked ? (accent ?? T.primary) : "#d1d5db",
      position: "relative", transition: "background 200ms",
    }}>
      <div style={{
        position: "absolute", top: 2, left: checked ? 18 : 2,
        width: 16, height: 16, borderRadius: "50%", background: "#fff",
        transition: "left 200ms",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }} />
    </div>
    <div>
      <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink }}>{label}</div>
      {sub && <div style={{ fontFamily: sans, fontSize: 11, color: T.muted, marginTop: 1 }}>{sub}</div>}
    </div>
  </button>
);

const CustomSelect: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}> = ({ value, onChange, options, placeholder }) => {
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
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "6px 10px", borderRadius: 9,
          border: `1px solid ${open ? T.primary : T.border}`,
          background: "#fff", cursor: "pointer",
          fontFamily: sans, fontSize: 12,
          color: selected ? T.ink : T.muted,
          boxShadow: open ? `0 0 0 3px ${T.primary}18` : "none",
          transition: "border-color 150ms, box-shadow 150ms",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ flex: 1 }}>{selected ? selected.label : (placeholder ?? "—")}</span>
        <ChevronDown
          size={11}
          style={{
            color: T.muted, flexShrink: 0,
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 150ms",
          }}
        />
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 200,
          background: "#fff", border: `1px solid ${T.border}`, borderRadius: 10,
          boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
          minWidth: "100%", overflow: "hidden",
        }}>
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              style={{
                width: "100%", padding: "8px 12px", border: "none",
                background: opt.value === value ? `${T.primary}0d` : "transparent",
                color: opt.value === value ? T.primary : T.ink,
                textAlign: "left", cursor: "pointer",
                fontFamily: sans, fontSize: 12,
                fontWeight: opt.value === value ? 600 : 400,
                display: "flex", alignItems: "center", justifyContent: "space-between",
                transition: "background 120ms",
              }}
              onMouseEnter={e => { if (opt.value !== value) e.currentTarget.style.background = "rgba(0,0,0,0.03)"; }}
              onMouseLeave={e => { if (opt.value !== value) e.currentTarget.style.background = "transparent"; }}
            >
              {opt.label}
              {opt.value === value && <Check size={11} style={{ color: T.primary, flexShrink: 0 }} />}
            </button>
          ))}
          {options.length === 0 && (
            <div style={{ padding: "10px 12px", fontSize: 12, color: T.muted, fontFamily: sans }}>
              Aucune option disponible
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const RateCell: React.FC<{ label: string; value: string; sub: string; color: string; small?: boolean }> = ({ label, value, sub, color, small }) => (
  <div>
    <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: small ? 16 : 20, color, lineHeight: 1 }}>{value}</div>
    <div style={{ fontFamily: mono, fontSize: 9, color: T.muted, marginTop: 2 }}>{sub}</div>
  </div>
);

const ToggleChip: React.FC<{ label: string }> = ({ label }) => (
  <span style={{
    padding: "3px 8px", borderRadius: 6, fontSize: 9, fontWeight: 700,
    textTransform: "uppercase", letterSpacing: "0.08em",
    background: "#eff6ff", color: "#3b82f6", border: "1px solid #93c5fd",
  }}>{label}</span>
);

const StatPill: React.FC<{ icon: React.ReactNode; label: string; value: number; accent?: string }> = ({ icon, label, value, accent }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 10, padding: "12px 18px",
    background: T.surface, border: `1px solid ${accent ? accent + "40" : T.border}`,
    borderRadius: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
  }}>
    <div style={{ color: accent ?? T.muted }}>{icon}</div>
    <div>
      <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted }}>{label}</div>
      <div style={{ fontFamily: serif, fontSize: 22, color: accent ?? T.ink, lineHeight: 1.1 }}>{value}</div>
    </div>
  </div>
);

const IconBtn: React.FC<{
  title: string; onClick: () => void; children: React.ReactNode;
  danger?: boolean; accent?: string; disabled?: boolean;
}> = ({ title, onClick, children, danger, accent, disabled }) => (
  <button
    title={title}
    onClick={onClick}
    disabled={disabled}
    style={{
      width: 30, height: 30, borderRadius: 8, border: `1px solid ${T.border}`,
      background: "transparent", cursor: disabled ? "not-allowed" : "pointer",
      display: "flex", alignItems: "center", justifyContent: "center",
      color: accent ?? (danger ? "#ef4444" : T.muted),
      opacity: disabled ? 0.4 : 1,
      transition: "background 150ms, color 150ms",
    }}
    onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = danger ? "#fef2f2" : "rgba(0,0,0,0.04)"; }}
    onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
  >
    {children}
  </button>
);

const ghostBtn: React.CSSProperties = {
  padding: "10px 20px", borderRadius: 10, border: `1px solid ${T.border}`,
  background: "transparent", cursor: "pointer", fontSize: 13,
  color: T.muted, fontFamily: sans, display: "flex", alignItems: "center", gap: 6,
};

const primaryBtn = (disabled: boolean): React.CSSProperties => ({
  display: "flex", alignItems: "center", gap: 8,
  padding: "10px 24px", borderRadius: 10,
  background: T.primary, color: "#fff", border: "none",
  cursor: disabled ? "not-allowed" : "pointer",
  fontSize: 13, fontWeight: 600, fontFamily: sans,
  opacity: disabled ? 0.6 : 1, transition: "opacity 150ms",
});

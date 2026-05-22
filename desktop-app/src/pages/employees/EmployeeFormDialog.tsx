import React, { useState } from "react";
import { Users, X } from "lucide-react";
import { useTranslation } from "l_i18n";
import { Card } from "../../components/ui/card";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { SearchableSelect } from "../../components/ui/SearchableSelect";
import { DateInput } from "../../components/ui/DateInput";
import { FormGroup } from "../../components/layout/FormGroup";
import { Button } from "../../components/ui/Button";
import type { Department, Grade, AteStatus, Employee } from "@hify/shared";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EmployeeFormData {
  id: string;
  name: string;
  grade: Grade;
  department_id: number | undefined;
  sub_department: string;
  speciality: string;
  ate_status: AteStatus;
  start_date: string;
  is_active: boolean;
  metadata: {
    job_title: string;
    birth_date: string;
    diploma: string;
    diploma_date: string;
  };
}

function toFormData(e: Employee): EmployeeFormData {
  return {
    id: String(e.id ?? ""),
    name: e.name,
    grade: e.grade,
    department_id: e.department_id,
    sub_department: e.sub_department ?? "",
    speciality: e.speciality ?? "",
    ate_status: e.ate_status,
    start_date: e.start_date ?? "",
    is_active: e.is_active,
    metadata: {
      job_title:    e.metadata?.job_title    ?? "",
      birth_date:   e.metadata?.birth_date   ?? "",
      diploma:      e.metadata?.diploma      ?? "",
      diploma_date: e.metadata?.diploma_date ?? "",
    },
  };
}

function emptyFormData(): EmployeeFormData {
  return {
    id: "", name: "", grade: "execution", department_id: undefined,
    sub_department: "", speciality: "", ate_status: "none",
    start_date: "", is_active: true,
    metadata: { job_title: "", birth_date: "", diploma: "", diploma_date: "" },
  };
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  mode: "create" | "edit";
  initial?: Employee;
  departments: Department[];
  onClose: () => void;
  onSaved: (data: EmployeeFormData) => Promise<void>;
}

const SectionDivider: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex items-center gap-4 pt-2">
    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] opacity-50 whitespace-nowrap">{label}</span>
    <div className="flex-1 h-px bg-black/5" />
  </div>
);

export const EmployeeFormDialog: React.FC<Props> = ({ mode, initial, departments, onClose, onSaved }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<EmployeeFormData>(() =>
    initial ? toFormData(initial) : emptyFormData()
  );
  const [saving, setSaving] = useState(false);

  const isCreate = mode === "create";
  const isValid = form.name.trim().length > 0 &&
    form.department_id !== undefined &&
    (isCreate ? !isNaN(parseInt(form.id, 10)) : true);

  const setMeta = (key: keyof EmployeeFormData["metadata"], val: string) =>
    setForm(f => ({ ...f, metadata: { ...f.metadata, [key]: val } }));

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl" />
      <Card
        width="100%"
        height="100%"
        theme="white"
        interactive={false}
        config={{ radius: 40 }}
        className="relative max-w-[920px] max-h-[90vh] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-10 py-7 border-b border-[var(--border)] bg-black/[0.01] flex-shrink-0">
          <div className="flex items-center gap-6">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-lg shadow-[var(--accent-crimson)]/20">
              <Users size={24} strokeWidth={1.5} />
            </div>
            <div>
              <Heading level={2} className="text-2xl tracking-tight">
                {isCreate ? t("employees.workforceRegistry") : (initial?.name ?? t("employees.agentIdentity"))}
              </Heading>
              <Text variant="small" weight={700} className="uppercase tracking-[0.15em] opacity-40 mt-0.5">
                {isCreate ? t("employees.onboardingPortal") : t("employees.edit")}
              </Text>
            </div>
          </div>
          <Button variant="ghost" onClick={onClose} className="w-10 h-10">
            <X size={18} className="opacity-55" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          <div className="p-10">
            <Stack gap={28}>

              {/* ── Identity ── */}
              <SectionDivider label={t("employees.agentIdentity")} />
              <div className={isCreate ? "grid grid-cols-[130px_1fr] gap-6" : ""}>
                {isCreate && (
                  <FormGroup label={t("employees.id")}>
                    <Input
                      autoFocus={isCreate}
                      value={form.id}
                      onChange={e => setForm({ ...form, id: e.target.value })}
                      placeholder={t("employees.idPlaceholder")}
                      className="h-16 text-2xl font-black text-center tracking-widest rounded-2xl bg-black/[0.02] border-transparent focus:bg-white transition-all duration-300"
                    />
                  </FormGroup>
                )}
                <FormGroup label={t("employees.fullName")}>
                  <Input
                    autoFocus={!isCreate}
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder={t("employees.namePlaceholder")}
                    className="text-2xl font-serif h-16 rounded-2xl bg-black/[0.02] border-transparent focus:bg-white transition-all duration-300 px-6"
                  />
                </FormGroup>
              </div>

              {/* ── Classification ── */}
              <SectionDivider label={t("employees.gradeClassification")} />
              <div className="grid grid-cols-2 gap-8">
                <FormGroup label={t("employees.hierarchicalGrade")}>
                  <div className="flex p-1.5 bg-black/[0.04] rounded-2xl gap-1">
                    {(["cadre", "maitrise", "execution"] as const).map(g => (
                      <button
                        key={g}
                        onClick={() => setForm({ ...form, grade: g })}
                        className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-200 ${form.grade === g ? "bg-white text-[var(--accent-crimson)] shadow-md shadow-black/5" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"}`}
                      >
                        {t(`employees.${g as any}`)}
                      </button>
                    ))}
                  </div>
                </FormGroup>
                <FormGroup label={t("employees.ateQualification")}>
                  <Select
                    value={form.ate_status}
                    onChange={v => setForm({ ...form, ate_status: v as AteStatus })}
                    options={[
                      { value: "none",     label: t("employees.none")      },
                      { value: "active",   label: t("employees.active")    },
                      { value: "inactive", label: t("employees.inactive")  },
                    ]}
                  />
                </FormGroup>
              </div>

              {/* ── Assignment ── */}
              <SectionDivider label={t("employees.primaryAssignment")} />
              <div className="grid grid-cols-2 gap-8">
                <FormGroup label={t("employees.primaryAssignment")}>
                  <SearchableSelect
                    value={form.department_id ?? ""}
                    onChange={v => setForm({ ...form, department_id: v as number })}
                    placeholder={t("employees.deptPlaceholder")}
                    options={departments.map(d => ({ value: d.id!, label: d.name }))}
                  />
                </FormGroup>
                <FormGroup label={t("employees.subDepartment")}>
                  <Input
                    value={form.sub_department}
                    onChange={e => setForm({ ...form, sub_department: e.target.value })}
                    placeholder={t("employees.subDeptPlaceholder")}
                    className="h-14"
                  />
                </FormGroup>
              </div>

              {/* ── Position ── */}
              <SectionDivider label={t("employees.position")} />
              <div className="grid grid-cols-2 gap-8">
                <FormGroup label={t("employees.jobTitle")}>
                  <Input
                    value={form.metadata.job_title}
                    onChange={e => setMeta("job_title", e.target.value)}
                    placeholder={t("employees.jobTitlePlaceholder")}
                    className="h-14 font-bold"
                  />
                </FormGroup>
                <FormGroup label={t("employees.role")}>
                  <Input
                    value={form.speciality}
                    onChange={e => setForm({ ...form, speciality: e.target.value })}
                    placeholder={t("employees.rolePlaceholder")}
                    className="h-14 font-bold"
                  />
                </FormGroup>
              </div>
              <div className="grid grid-cols-2 gap-8">
                <FormGroup label={t("employees.startDate")}>
                  <DateInput
                    value={form.start_date}
                    onChange={v => setForm({ ...form, start_date: v })}
                    className="h-14"
                  />
                </FormGroup>
                <FormGroup label={t("employees.birthDate")}>
                  <DateInput
                    value={form.metadata.birth_date}
                    onChange={v => setMeta("birth_date", v)}
                    className="h-14"
                  />
                </FormGroup>
              </div>

              {/* ── Education ── */}
              <SectionDivider label={t("employees.diploma")} />
              <div className="grid grid-cols-2 gap-8">
                <FormGroup label={t("employees.diploma")}>
                  <Input
                    value={form.metadata.diploma}
                    onChange={e => setMeta("diploma", e.target.value)}
                    placeholder={t("employees.diplomaPlaceholder")}
                    className="h-14"
                  />
                </FormGroup>
                <FormGroup label={t("employees.diplomaDate")}>
                  <DateInput
                    value={form.metadata.diploma_date}
                    onChange={v => setMeta("diploma_date", v)}
                    className="h-14"
                  />
                </FormGroup>
              </div>

              {/* ── Status ── */}
              <div className="flex items-center justify-between p-5 rounded-2xl bg-black/[0.02] border border-[var(--border)]">
                <Stack gap={2}>
                  <Text variant="small" weight={800} className="uppercase tracking-widest">{t("employees.activeStatus")}</Text>
                  <Text variant="muted" size="xs">{t("employees.activeStatusDesc")}</Text>
                </Stack>
                <button
                  onClick={() => setForm({ ...form, is_active: !form.is_active })}
                  className={`w-14 h-8 rounded-full p-1.5 transition-all duration-300 flex items-center ${form.is_active ? "bg-[var(--color-ok)]" : "bg-black/10"}`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 ${form.is_active ? "translate-x-6" : "translate-x-0"}`} />
                </button>
              </div>

              {/* ── Actions ── */}
              <div className="flex gap-4 pt-6 border-t border-[var(--border)]">
                <Button variant="ghost" className="flex-1 h-13 uppercase font-black text-[10px] tracking-widest" onClick={onClose}>
                  {t("employees.discard")}
                </Button>
                <Button
                  variant="primary"
                  className="flex-[2.5] h-13 shadow-xl shadow-[var(--accent-crimson)]/20 text-sm font-black tracking-widest"
                  onClick={async () => { setSaving(true); await onSaved(form); setSaving(false); }}
                  disabled={saving || !isValid}
                  isLoading={saving}
                >
                  {isCreate ? t("employees.commit") : t("employees.saveChanges")}
                </Button>
              </div>

            </Stack>
          </div>
        </div>
      </Card>
    </div>
  );
};

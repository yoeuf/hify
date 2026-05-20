import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserPlus, Monitor, ShieldCheck } from "lucide-react";
import { api } from "../../../lib/api";
import { useAuthStore } from "../../../store/auth";
import { T, serif, sans, mono } from "../../../lib/tokens";
import { Section } from "./TrainingSection";
import { useTranslation } from "l_i18n";

const STALE = 5 * 60 * 1000;

interface WebUser {
  id: number;
  username: string;
  password_plain: string;
  department_id: number;
  is_active: boolean;
  created_at: string | null;
}

const GRADE_COLOR: Record<string, string> = {
  cadre: "#3b82f6", maitrise: "#8b5cf6", execution: "#6b7280",
};

function formatTs(ts: string | null) {
  if (!ts) return "—";
  const d = new Date(ts);
  return d.toLocaleDateString("fr-DZ", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function PeopleSection({ yearValue, hideWebUsers }: { yearValue: number; hideWebUsers?: boolean }) {
  const token = useAuthStore((s) => s.token);
  const { t } = useTranslation();

  const GRADE_LABEL: Record<string, string> = {
    cadre: t("dashboard.gradeExecutive"),
    maitrise: t("dashboard.gradeSupervisor"),
    execution: t("dashboard.gradeWorker"),
  };

  const { data: employees = [], isLoading: l1 } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
    staleTime: STALE,
  });

  const { data: webUsers = [], isLoading: l2 } = useQuery({
    queryKey: ["web-users"],
    queryFn: () =>
      fetch("http://localhost:3011/api/web-users", {
        headers: { Authorization: `Bearer ${token ?? ""}` },
      })
        .then((r) => (r.ok ? (r.json() as Promise<WebUser[]>) : []))
        .catch(() => [] as WebUser[])
        .then((wu) =>
          wu
            .filter((u) => u.username.toLowerCase() !== "admin")
            .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
        ),
    staleTime: STALE,
  });

  const loading = l1 || l2;

  const newEmployees = useMemo(
    () => employees
      .filter((e) => e.start_date?.startsWith(String(yearValue)))
      .sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? "")),
    [employees, yearValue]
  );

  return (
    <Section
      icon={<UserPlus size={18} />}
      title={t("dashboard.peopleTitle")}
      subtitle={`${t("dashboard.peopleSubtitlePrefix")} ${yearValue} ${t("dashboard.peopleSubtitleSuffix")}`}
    >
      {loading ? (
        <div style={{ display: "flex", gap: 24 }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            {[1, 2, 3].map((i) => <div key={i} style={{ height: 52, borderRadius: 12, background: "rgba(0,0,0,0.05)" }} />)}
          </div>
          <div style={{ width: 260, display: "flex", flexDirection: "column", gap: 10 }}>
            {[1, 2].map((i) => <div key={i} style={{ height: 52, borderRadius: 12, background: "rgba(0,0,0,0.05)" }} />)}
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: hideWebUsers ? "1fr" : "1fr 300px", gap: 28 }}>
          {/* New employees */}
          <div>
            <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 12 }}>
              {newEmployees.length} {t("dashboard.peopleNewIn")} {yearValue}
            </div>
            {newEmployees.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px 0", color: T.muted }}>
                <UserPlus size={28} style={{ margin: "0 auto 8px", display: "block" }} />
                <span style={{ fontFamily: sans, fontSize: 13 }}>{t("dashboard.peopleNoNew")}</span>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 360, overflowY: "auto" }}>
                {newEmployees.map((emp) => (
                  <div key={emp.id} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 14px", borderRadius: 12,
                    border: `1px solid ${T.border}`, background: "rgba(0,0,0,0.01)",
                  }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                      background: `${GRADE_COLOR[emp.grade] ?? "#6b7280"}15`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, color: GRADE_COLOR[emp.grade] ?? "#6b7280", textTransform: "uppercase" }}>
                        {emp.grade.slice(0, 1)}
                      </span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: T.ink, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {emp.name}
                      </div>
                      <div style={{ fontFamily: sans, fontSize: 11, color: T.muted }}>
                        {GRADE_LABEL[emp.grade]} {emp.speciality ? `· ${emp.speciality}` : ""}
                      </div>
                    </div>
                    <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, flexShrink: 0 }}>
                      {emp.start_date?.slice(5) ?? ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Web users — hidden for past years */}
          {!hideWebUsers && (
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.14em", color: T.muted, marginBottom: 12 }}>
                {t("dashboard.peopleWebAccess")}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {webUsers.slice(0, 8).map((wu) => (
                  <div key={wu.id} style={{
                    padding: "12px 14px", borderRadius: 12,
                    border: `1px solid ${T.border}`,
                    background: wu.is_active ? "rgba(0,0,0,0.01)" : "rgba(0,0,0,0.03)",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Monitor size={13} style={{ color: wu.is_active ? T.primary : T.muted, flexShrink: 0 }} />
                      <span style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: wu.is_active ? T.ink : T.muted, flex: 1 }}>
                        {wu.username}
                      </span>
                      {wu.is_active && (
                        <ShieldCheck size={12} style={{ color: "var(--color-ok)" }} />
                      )}
                    </div>
                    <div style={{ fontFamily: sans, fontSize: 10, color: T.muted, marginTop: 4, paddingLeft: 21 }}>
                      {formatTs(wu.created_at)}
                    </div>
                  </div>
                ))}
                {webUsers.length === 0 && (
                  <div style={{ textAlign: "center", padding: "24px 0", color: T.muted }}>
                    <Monitor size={24} style={{ margin: "0 auto 8px", display: "block" }} />
                    <span style={{ fontFamily: sans, fontSize: 12 }}>{t("dashboard.peopleNoWebUser")}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

import React from "react";
import { useNavigate } from "react-router-dom";
import { Compass, Building2, Users, BookOpen, TrendingUp, FileText, LayoutGrid, Settings, ChevronRight } from "lucide-react";
import { T, sans } from "../../../lib/tokens";
import { Section } from "./TrainingSection";
import { useTranslation } from "l_i18n";

export function QuickAccessSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const links = [
    { label: t("dashboard.quickDepartments"), path: "/departments", icon: Building2 },
    { label: t("dashboard.quickEmployees"), path: "/employees", icon: Users },
    { label: t("dashboard.quickFormation"), path: "/budget", icon: BookOpen },
    { label: t("dashboard.quickRealisation"), path: "/realisation", icon: TrendingUp },
    { label: t("dashboard.quickReports"), path: "/reports", icon: FileText },
    { label: t("dashboard.quickAte"), path: "/ate", icon: LayoutGrid },
    { label: t("dashboard.quickSettings"), path: "/settings", icon: Settings },
  ];

  return (
    <Section icon={<Compass size={18} />} title={t("dashboard.quickAccessTitle")} subtitle={t("dashboard.quickAccessSubtitle")}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
        {links.map(({ label, path, icon: Icon }) => (
          <button
            key={path}
            onClick={() => navigate(path)}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "12px 14px", borderRadius: 12,
              background: "rgba(0,0,0,0.018)",
              border: `1px solid ${T.border}`,
              cursor: "pointer", textAlign: "left",
              transition: "background 0.15s ease, border-color 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = `${T.primary}0c`;
              e.currentTarget.style.borderColor = `${T.primary}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(0,0,0,0.018)";
              e.currentTarget.style.borderColor = T.border;
            }}
          >
            <div style={{
              width: 30, height: 30, borderRadius: 9, flexShrink: 0,
              background: `${T.primary}10`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: T.primary,
            }}>
              <Icon size={15} />
            </div>
            <span style={{ flex: 1, fontFamily: sans, fontSize: 12.5, fontWeight: 700, color: T.ink }}>
              {label}
            </span>
            <ChevronRight size={14} style={{ color: T.muted, flexShrink: 0 }} />
          </button>
        ))}
      </div>
    </Section>
  );
}

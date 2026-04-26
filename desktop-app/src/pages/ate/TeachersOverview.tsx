import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Users,
  Loader2,
  Mail,
  Phone,
  ArrowRight,
  LayoutGrid,
  List,
  UserCheck,
  X,
} from "lucide-react";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import TeachersImporter from "../../components/importers/TeachersImporter";
import { ImportButton } from "../../components/ui/CollectionButtons";

const TYPE_CONFIG = {
  external: { label: "External", color: "#f59e0b", bg: "#fffbeb", avatarBg: "#fef3c7", border: "#fcd34d" },
  internal: { label: "Internal", color: "#3b82f6", bg: "#eff6ff", avatarBg: "#dbeafe", border: "#93c5fd" },
};

export default function ATETeachers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "INTERNAL" | "EXTERNAL">("ALL");
  const [activeOnly, setActiveOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [showImport, setShowImport] = useState(false);

  const { data: teachers, isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: api.teachers.list,
  });

  const filtered = useMemo(() => {
    if (!teachers) return [];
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
      <div style={{ height: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Loader2 className="animate-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>
          Loading teachers…
        </span>
      </div>
    );
  }

  const externalCount = teachers?.filter(t => t.is_external).length ?? 0;
  const activeCount = teachers?.filter(t => t.is_active).length ?? 0;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 40, gap: 24 }}>
        <div>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.24em", textTransform: "uppercase", color: T.muted, marginBottom: 12 }}>
            ATE · People
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 56, fontWeight: 400, margin: 0, lineHeight: 1, color: T.ink }}>
            Teachers
          </h1>
          <p style={{ color: T.ink2, fontSize: 16, marginTop: 12, maxWidth: 520 }}>
            Trainers and instructors registered for ATE. Manage internal staff and external contractors.
          </p>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <HeaderStat label="Total" value={teachers?.length ?? 0} />
          <HeaderStat label="External" value={externalCount} />
          <HeaderStat label="Active" value={activeCount} />
        </div>
      </div>

      {/* Import panel */}
      {showImport && (
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
            <button
              onClick={() => setShowImport(false)}
              style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: T.muted, fontSize: 13 }}
            >
              <X size={14} /> Close importer
            </button>
          </div>
          <TeachersImporter
            onComplete={() => {
              queryClient.invalidateQueries({ queryKey: ["teachers"] });
              setShowImport(false);
            }}
          />
        </div>
      )}

      {/* Toolbar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        marginBottom: 24,
        padding: "12px 16px",
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 16,
        boxShadow: "0 2px 8px rgba(0,0,0,0.02)"
      }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
          <input
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search by name or email…"
            style={{
              width: "100%",
              padding: "10px 12px 10px 40px",
              borderRadius: 10,
              border: `1px solid ${T.border}`,
              background: T.bg,
              fontFamily: sans,
              fontSize: 14,
              outline: "none",
              color: T.ink,
            }}
          />
        </div>

        <div style={{ display: "flex", background: "rgba(0,0,0,0.03)", padding: 3, borderRadius: 10 }}>
          {(["ALL", "INTERNAL", "EXTERNAL"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.02em",
                background: typeFilter === t ? "#fff" : "transparent",
                color: typeFilter === t ? T.primary : T.muted,
                boxShadow: typeFilter === t ? "0 2px 6px rgba(0,0,0,0.05)" : "none",
                transition: "all 200ms",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          onClick={() => setActiveOnly(a => !a)}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            border: `1px solid ${activeOnly ? "#22c55e" : T.border}`,
            cursor: "pointer",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            background: activeOnly ? "#22c55e15" : "transparent",
            color: activeOnly ? "#22c55e" : T.muted,
            boxShadow: activeOnly ? "0 2px 8px #22c55e22" : "none",
            transition: "all 200ms",
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <UserCheck size={12} /> Active
        </button>

        <div style={{ display: "flex", background: "rgba(0,0,0,0.03)", padding: 3, borderRadius: 10, gap: 2 }}>
          {(["table", "cards"] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              title={mode === "table" ? "Row view" : "Card view"}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: viewMode === mode ? "#fff" : "transparent",
                color: viewMode === mode ? T.primary : T.muted,
                boxShadow: viewMode === mode ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
                transition: "all 200ms",
              }}
            >
              {mode === "table" ? <List size={15} /> : <LayoutGrid size={15} />}
            </button>
          ))}
        </div>

        <ImportButton onClick={() => setShowImport(s => !s)} label="Import" />
      </div>

      {/* Table view */}
      {viewMode === "table" ? (
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ background: "rgba(0,0,0,0.02)", borderBottom: `1px solid ${T.border}` }}>
                <th style={TH}>Teacher</th>
                <th style={TH}>Type</th>
                <th style={TH}>Email</th>
                <th style={TH}>Phone</th>
                <th style={TH}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t, idx) => {
                const cfg = TYPE_CONFIG[t.is_external ? "external" : "internal"];
                return (
                  <tr
                    key={t.id}
                    onClick={() => t.id && navigate(`/ate/teachers/${t.id}`)}
                    style={{
                      borderBottom: idx === filtered.length - 1 ? "none" : `1px solid ${T.border}`,
                      transition: "background 150ms",
                      cursor: "pointer",
                    }}
                    className="teacher-row"
                  >
                    <td style={{ padding: "16px 20px", borderLeft: `3px solid ${cfg.border}` }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: "50%",
                          background: cfg.avatarBg, color: cfg.color,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontWeight: 700, fontSize: 13,
                        }}>
                          {t.name.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: T.ink, fontSize: 14 }}>{t.name}</div>
                          <div style={{ fontSize: 12, color: T.muted, fontFamily: mono }}>#{t.id}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <TypeBadge isExternal={t.is_external} />
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      {t.email ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: T.ink2 }}>
                          <Mail size={13} style={{ color: T.muted }} /> {t.email}
                        </div>
                      ) : (
                        <span style={{ color: T.muted, fontSize: 13 }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      {t.phone ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: T.ink2 }}>
                          <Phone size={13} style={{ color: T.muted }} /> {t.phone}
                        </div>
                      ) : (
                        <span style={{ color: T.muted, fontSize: 13 }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      {t.is_active ? (
                        <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em", color: "#22c55e" }}>Active</span>
                      ) : (
                        <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: T.muted }}>Inactive</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState />}
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 }}>
            {filtered.map(t => <TeacherCard key={t.id} teacher={t} onClick={() => t.id && navigate(`/ate/teachers/${t.id}`)} />)}
          </div>
          {filtered.length === 0 && <EmptyState />}
        </>
      )}

      <style>{`
        .teacher-row:hover { background: rgba(0,0,0,0.015); }
        .teacher-card:hover .card-cta { opacity: 1 !important; transform: translateX(0) !important; }
      `}</style>
    </div>
  );
}

const TH: React.CSSProperties = {
  padding: "14px 20px",
  fontSize: 11,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: T.muted,
};

const HeaderStat: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div style={{ textAlign: "right" }}>
    <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontFamily: serif, fontSize: 32, color: T.ink, lineHeight: 1 }}>{value}</div>
  </div>
);

const TypeBadge: React.FC<{ isExternal: boolean }> = ({ isExternal }) => {
  const cfg = TYPE_CONFIG[isExternal ? "external" : "internal"];
  return (
    <div style={{
      display: "inline-flex",
      alignItems: "center",
      padding: "3px 9px",
      borderRadius: 6,
      background: cfg.avatarBg,
      color: cfg.color,
      border: `1px solid ${cfg.border}`,
      fontSize: 10,
      fontWeight: 800,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
    }}>
      {cfg.label}
    </div>
  );
};

type TeacherCardProps = { teacher: { id?: number; name: string; email?: string; phone?: string; is_external: boolean; is_active: boolean }; onClick: () => void };

const TeacherCard: React.FC<TeacherCardProps> = ({ teacher: t, onClick }) => {
  const cfg = TYPE_CONFIG[t.is_external ? "external" : "internal"];
  return (
    <div
      className="teacher-card"
      onClick={onClick}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        background: cfg.bg,
        border: `1px solid ${T.border}`,
        borderRadius: 20,
        overflow: "hidden",
        transition: "box-shadow 250ms, transform 250ms",
        cursor: "pointer",
      }}
    >
      {/* Type corner badge */}
      <div style={{ position: "absolute", top: 0, right: 0 }}>
        <div style={{
          padding: "4px 10px",
          background: cfg.avatarBg,
          color: cfg.color,
          fontSize: 9,
          fontWeight: 900,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          borderBottom: `1px solid ${cfg.border}`,
          borderLeft: `1px solid ${cfg.border}`,
          borderBottomLeftRadius: 10,
        }}>
          {cfg.label}
        </div>
      </div>

      <div style={{ padding: "20px 20px 16px", display: "flex", flexDirection: "column", flex: 1, gap: 0 }}>
        {/* Avatar + name */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16, marginTop: 4 }}>
          <div style={{
            width: 44, height: 44, borderRadius: "50%",
            background: cfg.avatarBg, color: cfg.color,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: 16, flexShrink: 0,
          }}>
            {t.name.charAt(0)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: serif, fontSize: 15, fontWeight: 700, color: T.ink, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {t.name}
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: t.is_active ? "#22c55e" : T.muted, marginTop: 3 }}>
              {t.is_active ? "Active" : "Inactive"}
            </div>
          </div>
        </div>

        {/* Contact rows */}
        <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Mail size={12} style={{ color: T.muted, flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: t.email ? T.ink2 : T.muted, fontStyle: t.email ? "normal" : "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {t.email ?? "No email"}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Phone size={12} style={{ color: T.muted, flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: t.phone ? T.ink2 : T.muted, fontStyle: t.phone ? "normal" : "italic" }}>
              {t.phone ?? "No phone"}
            </span>
          </div>
        </div>

        {/* Hover CTA */}
        <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
          <div
            className="card-cta"
            style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              fontSize: 9, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.12em",
              color: cfg.color,
              opacity: 0, transform: "translateX(6px)",
              transition: "opacity 200ms, transform 200ms",
            }}
          >
            View <ArrowRight size={11} />
          </div>
        </div>
      </div>
    </div>
  );
};

const EmptyState: React.FC = () => (
  <div style={{ padding: "80px 20px", textAlign: "center" }}>
    <Users size={48} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 16px" }} />
    <h3 style={{ fontFamily: serif, fontSize: 24, color: T.muted, margin: 0 }}>No teachers found</h3>
    <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Try adjusting your search or filters.</p>
  </div>
);

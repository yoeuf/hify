import { useNavigate } from "react-router-dom";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { T, serif, sans } from "../lib/tokens";

export type SubPage = {
  label: string;
  path: string;
  description?: string;
  icon?: LucideIcon;
};

export default function SubPageGrid({ items }: { items: SubPage[] }) {
  const navigate = useNavigate();
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
        gap: 16,
      }}
    >
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <button
            key={it.path}
            type="button"
            onClick={() => navigate(it.path)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 14,
              padding: 18,
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 14,
              cursor: "pointer",
              textAlign: "left",
              minHeight: 160,
              transition: "transform 160ms, box-shadow 160ms, border-color 160ms",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 8px 22px rgba(0,0,0,0.06)";
              e.currentTarget.style.borderColor = T.borderStrong;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "none";
              e.currentTarget.style.borderColor = T.border;
            }}
          >
            {Icon && (
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "oklch(0.95 0.02 35)",
                  color: T.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={18} />
              </div>
            )}
            <div style={{ width: "100%" }}>
              <div
                style={{
                  fontFamily: serif,
                  fontSize: 22,
                  fontWeight: 400,
                  color: T.ink,
                  lineHeight: 1.2,
                }}
              >
                {it.label}
              </div>
              {it.description && (
                <div
                  style={{
                    fontFamily: sans,
                    fontSize: 13,
                    color: T.ink2,
                    marginTop: 8,
                    lineHeight: 1.55,
                  }}
                >
                  {it.description}
                </div>
              )}
            </div>
            <div
              style={{
                marginTop: "auto",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                color: T.muted,
                fontFamily: sans,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Open <ChevronRight size={12} />
            </div>
          </button>
        );
      })}
    </div>
  );
}

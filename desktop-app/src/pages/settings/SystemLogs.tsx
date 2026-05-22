import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Activity, RefreshCw } from "lucide-react";
import { api } from "../../lib/api";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { mono, sans, serif } from "../../lib/tokens";
import type { SystemLog } from "@hify/shared";
import { useTranslation } from "l_i18n";

// ── Constants ─────────────────────────────────────────────────────────────────

const ACTION_CFG: Record<string, { color: string; bg: string; border: string }> = {
  created: { color: "#16a34a", bg: "#dcfce7", border: "#bbf7d0" },
  updated: { color: "#1d4ed8", bg: "#dbeafe", border: "#bfdbfe" },
  deleted: { color: "#dc2626", bg: "#fee2e2", border: "#fecaca" },
};

const LOG_TYPE_COLOR: Record<string, string> = {
  audit:       "#6b7280",
  attendance:  "#7c3aed",
  import:      "#0369a1",
  reallocation:"#92400e",
};

const ACTIONS = ["all", "created", "updated", "deleted"] as const;

// ── Page ──────────────────────────────────────────────────────────────────────

export default function SystemLogsPage() {
  const { t } = useTranslation("settings");
  const navigate = useNavigate();

  const { data: logs = [], isLoading, error } = useQuery({
    queryKey: ["systemLogs"],
    queryFn: api.systemLogs.list,
    refetchInterval: 15_000,
    staleTime: 0,
    retry: 1,
  });

  const entityTypes = useMemo(() => {
    const types = new Set(logs.map(l => l.entity_type).filter(Boolean) as string[]);
    return Array.from(types).sort();
  }, [logs]);

  const [filterEntity, setFilterEntity] = useState("all");
  const [filterAction, setFilterAction] = useState<typeof ACTIONS[number]>("all");

  const filtered = useMemo(() =>
    logs.filter(l => {
      if (filterEntity !== "all" && l.entity_type !== filterEntity) return false;
      if (filterAction !== "all" && l.action !== filterAction) return false;
      return true;
    }),
    [logs, filterEntity, filterAction]
  );

  return (
    <PageWrapper locked={true}>
      <Stack gap={32} className="flex-1 overflow-hidden">

        {/* ── Header ───────────────────────────────────────────── */}
        <header className="flex-none pt-2 flex items-center gap-4">
          <button
            onClick={() => navigate("/settings")}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-black/5 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <Heading level={1}>
            {t("systemLogsTitle")} <span className="text-[var(--accent-crimson)]">{t("systemLogsAccent")}</span>
          </Heading>
          <div className="ml-auto flex items-center gap-3">
            <Activity size={14} className="text-[var(--text-muted)]" />
            <Text variant="muted" size="sm" weight={700} className="font-mono">
              {filtered.length} / {logs.length}
            </Text>
          </div>
        </header>

        {/* ── Filters ──────────────────────────────────────────── */}
        <div className="flex-none flex flex-col gap-3">
          {/* Entity type pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <FilterPill active={filterEntity === "all"} onClick={() => setFilterEntity("all")}>
              {t("systemLogsAllEntities")}
            </FilterPill>
            {entityTypes.map(et => (
              <FilterPill key={et} active={filterEntity === et} onClick={() => setFilterEntity(et)}>
                {et}
              </FilterPill>
            ))}
          </div>

          {/* Action pills */}
          <div className="flex items-center gap-2">
            {ACTIONS.map(a => (
              <FilterPill key={a} active={filterAction === a} onClick={() => setFilterAction(a)} small>
                {a === "all" ? t("systemLogsAllActions") : a}
              </FilterPill>
            ))}
          </div>
        </div>

        {/* ── Log list ─────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          {error ? (
            <div className="py-16 text-center">
              <Text variant="muted" size="sm" className="opacity-70 mb-1">{t("systemLogsLoadError")}</Text>
              <pre className="text-[10px] text-red-500 mt-2 font-mono break-all whitespace-pre-wrap max-w-xl mx-auto">
                {String(error)}
              </pre>
            </div>
          ) : isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-32 text-center">
              <Text variant="muted" className="opacity-50">{t("systemLogsEmpty")}</Text>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {filtered.map(log => <LogRow key={log.id} log={log} />)}
            </div>
          )}
        </div>

      </Stack>
    </PageWrapper>
  );
}

// ── Components ────────────────────────────────────────────────────────────────

function FilterPill({ active, onClick, children, small }: {
  active: boolean; onClick: () => void; children: React.ReactNode; small?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        rounded-full border font-black uppercase tracking-widest transition-all duration-150
        ${small ? "px-3 py-0.5 text-[9px]" : "px-3 py-1 text-[10px]"}
        ${active
          ? "bg-[var(--accent-crimson)] text-white border-[var(--accent-crimson)]"
          : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"}
      `}
    >
      {children}
    </button>
  );
}

function LogRow({ log }: { log: SystemLog }) {
  const [open, setOpen] = useState(false);
  const actionCfg = ACTION_CFG[log.action] ?? { color: "#6b7280", bg: "#f3f4f6", border: "#e5e7eb" };
  const typeColor = LOG_TYPE_COLOR[log.log_type] ?? "#6b7280";

  const ts = new Date(log.timestamp);
  const dateStr = ts.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = ts.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  let payloadPreview = "";
  let payloadPretty = "";
  try {
    const parsed = JSON.parse(log.payload);
    const keys = Object.keys(parsed);
    if (keys.length > 0) {
      payloadPreview = keys.slice(0, 3).map(k => `${k}: ${JSON.stringify(parsed[k])}`).join("  ·  ");
    }
    payloadPretty = JSON.stringify(parsed, null, 2);
  } catch {
    payloadPreview = log.payload;
    payloadPretty = log.payload;
  }

  return (
    <div
      onClick={() => setOpen(o => !o)}
      className="group flex items-start gap-4 p-4 rounded-xl border border-[var(--border)] bg-white hover:border-black/10 hover:shadow-sm transition-all cursor-pointer"
    >
      {/* Action badge */}
      <span
        className="flex-shrink-0 mt-0.5 px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-[0.15em]"
        style={{ color: actionCfg.color, background: actionCfg.bg, border: `1px solid ${actionCfg.border}` }}
      >
        {log.action}
      </span>

      {/* Middle: entity + payload */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span style={{ fontFamily: sans, fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>
            {log.entity_type ?? "—"}
          </span>
          {log.entity_id != null && (
            <span style={{ fontFamily: mono, fontSize: 11, color: "var(--text-muted)", opacity: 0.7 }}>
              #{log.entity_id}
            </span>
          )}
          <span
            className="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest"
            style={{ color: typeColor, background: `${typeColor}18` }}
          >
            {log.log_type}
          </span>
        </div>

        {payloadPreview && (
          <p style={{ fontFamily: mono, fontSize: 10, color: "var(--text-muted)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {payloadPreview}
          </p>
        )}

        {open && payloadPretty && payloadPretty !== "{}" && (
          <pre
            className="mt-3 text-[10px] leading-relaxed p-3 rounded-lg overflow-x-auto"
            style={{ fontFamily: mono, color: "var(--text-muted)", background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
          >
            {payloadPretty}
          </pre>
        )}
      </div>

      {/* Timestamp */}
      <div className="flex-shrink-0 text-right">
        <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: "var(--text-main)" }}>{timeStr}</div>
        <div style={{ fontFamily: sans, fontSize: 10, color: "var(--text-muted)" }}>{dateStr}</div>
      </div>
    </div>
  );
}

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2, ChevronDown, Check, X,
  Users, Clock, Calendar, FileSpreadsheet,
} from "lucide-react";
import * as XLSXStyle from "xlsx-js-style";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../../lib/api";
import { T, serif, sans, mono } from "../../lib/tokens";
import { useToast } from "../../components/ui/toast-tsx/Toast";
import { Button } from "@hify/ui";
import { ExportButton } from "../../components/ui/CollectionButtons";
import type {
  Session,
  RecurringProgram,
  SessionAttendance,
  Department,
  Training,
  TrainingAssignment,
  TrainingHistory,
  Employee,
} from "@hify/shared";

// ─── types ────────────────────────────────────────────────────────────────────

type Period = "1 Mois" | "3 Mois" | "6 Mois" | "1 An" | "Personnalisé";

interface RealisationRow {
  departmentId: number;
  departmentName: string;
  title: string;
  participants: number;
  hours: number;
  date: string;
  cost: number;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

const fmtDate = (iso: string) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const fmtNum = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);
const fmtDA  = (n: number) => fmtNum(n) + " DA";

const getPeriodRange = (period: Period, customRange: { du: string; au: string }) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  let start = new Date(year, month, 1);
  let end   = new Date(year, month + 1, 0);

  if (period === "3 Mois") {
    const t = Math.floor(month / 3);
    start = new Date(year, t * 3, 1);
    end   = new Date(year, (t + 1) * 3, 0);
  } else if (period === "6 Mois") {
    const s = Math.floor(month / 6);
    start = new Date(year, s * 6, 1);
    end   = new Date(year, (s + 1) * 6, 0);
  } else if (period === "1 An") {
    start = new Date(year, 0, 1);
    end   = new Date(year, 11, 31);
  } else if (period === "Personnalisé") {
    const [d1, m1, y1] = customRange.du.split("/").map(Number);
    const [d2, m2, y2] = customRange.au.split("/").map(Number);
    if (y1 && y2) { start = new Date(y1, m1 - 1, d1); end = new Date(y2, m2 - 1, d2); }
  }
  return { start, end };
};

const getPeriodLabel = (period: Period, range: { start: Date; end: Date }) => {
  if (period === "1 Mois")  return range.start.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).toUpperCase();
  if (period === "3 Mois")  return `T${Math.floor(range.start.getMonth() / 3) + 1} ${range.start.getFullYear()}`;
  if (period === "6 Mois")  return `S${Math.floor(range.start.getMonth() / 6) + 1} ${range.start.getFullYear()}`;
  if (period === "1 An")    return `ANNÉE ${range.start.getFullYear()}`;
  return `${fmtDate(range.start.toISOString())} – ${fmtDate(range.end.toISOString())}`;
};

const PERIOD_OPTS: Period[] = ["1 Mois", "3 Mois", "6 Mois", "1 An", "Personnalisé"];

// ─── Training row card ────────────────────────────────────────────────────────

const TrainingCard: React.FC<{ row: RealisationRow }> = ({ row }) => (
  <div style={{
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 16px", background: T.surface, border: `1px solid ${T.border}`,
    borderRadius: 12, gap: 16,
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
      <div style={{
        width: 34, height: 34, borderRadius: 9, flexShrink: 0,
        background: "color-mix(in srgb, var(--primary) 8%, transparent)",
        color: T.primary,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <FileSpreadsheet size={16} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontFamily: serif, fontSize: 14, fontWeight: 600, color: T.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {row.title}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
          <span style={{ fontSize: 10, fontFamily: mono, color: T.muted }}>
            <Calendar size={9} style={{ display: "inline", marginRight: 3 }} />{fmtDate(row.date)}
          </span>
        </div>
      </div>
    </div>

    {/* Right: stats */}
    <div style={{ display: "flex", alignItems: "center", gap: 1, borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}`, flexShrink: 0 }}>
      <StatCell icon={<Users size={11} />} label="Participants" value={String(row.participants)} />
      <StatCell icon={<Clock size={11} />} label="Heures" value={`${row.hours}h`} />
      <StatCell icon={null} label="Coût" value={row.cost > 0 ? fmtDA(row.cost) : "0 DA"} accent={row.cost > 0} />
    </div>
  </div>
);

const StatCell: React.FC<{ icon: React.ReactNode; label: string; value: string; accent?: boolean }> = ({ icon, label, value, accent }) => (
  <div style={{ padding: "8px 14px", background: T.elevated, borderRight: `1px solid ${T.border}`, textAlign: "center", minWidth: 80 }}>
    <p style={{ margin: "0 0 2px", fontSize: 9, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em", display: "flex", alignItems: "center", justifyContent: "center", gap: 3 }}>
      {icon}{label}
    </p>
    <p style={{ margin: 0, fontSize: 13, fontFamily: mono, fontWeight: 800, color: accent ? T.primary : T.ink }}>{value}</p>
  </div>
);

// ─── Department block ─────────────────────────────────────────────────────────

const DepartmentBlock: React.FC<{ dept: Department; rows: RealisationRow[] }> = ({ dept, rows }) => {
  const totalP = rows.reduce((s, r) => s + r.participants, 0);
  const totalH = rows.reduce((s, r) => s + r.hours, 0);
  const totalC = rows.reduce((s, r) => s + r.cost, 0);

  return (
    <div>
      {/* Dept header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Building2 size={13} style={{ color: T.muted }} />
          <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: T.ink2 }}>
            {dept.name}
          </span>
          <span style={{ fontSize: 10, fontWeight: 700, color: T.primary, background: T.elevated, padding: "1px 6px", borderRadius: 4, border: `1px solid ${T.border}` }}>
            {rows.length}
          </span>
        </div>
        {(totalP > 0 || totalH > 0) && (
          <div style={{ display: "flex", gap: 16, fontSize: 11, fontFamily: mono, color: T.muted }}>
            <span>{totalP} participants</span>
            <span>{totalH}h formation</span>
            {totalC > 0 && <span style={{ color: T.ink2, fontWeight: 700 }}>{fmtDA(totalC)}</span>}
          </div>
        )}
      </div>

      {/* Rows */}
      {rows.length === 0 ? (
        <div style={{ paddingLeft: 20 }}>
          <p style={{ margin: 0, color: T.muted, fontSize: 13, fontStyle: "italic", padding: "10px 16px", background: T.elevated, borderRadius: 10, border: `1px solid ${T.border}` }}>
            Aucune formation réalisée pour cette période.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 20 }}>
          {rows.map((r, i) => <TrainingCard key={i} row={r} />)}

          {/* Totals */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 16px", marginTop: 2,
            borderRadius: 10, background: T.elevated, border: `1px solid ${T.border}`,
          }}>
            <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: T.ink2 }}>
              Total {dept.name}
            </span>
            <div style={{ display: "flex", gap: 20, fontFamily: mono, fontSize: 12, fontWeight: 800, color: T.ink }}>
              <span>{totalP} participants</span>
              <span>{totalH}h</span>
              <span>{fmtDA(totalC)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Summary stats bar ────────────────────────────────────────────────────────

const StatBar: React.FC<{ rows: RealisationRow[]; label: string }> = ({ rows, label }) => {
  const totalP = rows.reduce((s, r) => s + r.participants, 0);
  const totalH = rows.reduce((s, r) => s + r.hours, 0);
  const totalC = rows.reduce((s, r) => s + r.cost, 0);
  const depts  = new Set(rows.map(r => r.departmentId)).size;

  return (
    <div style={{ display: "flex", gap: 1, marginBottom: 28, background: T.border, borderRadius: 16, overflow: "hidden" }}>
      {[
        { label: "Formations réalisées", value: String(rows.length),        accent: T.primary },
        { label: "Directions concernées", value: String(depts),             accent: T.ink2    },
        { label: "Total participants",    value: String(totalP),            accent: "#166534" },
        { label: "Total heures",          value: `${totalH}h`,             accent: T.ink2    },
        { label: "Coût total",            value: totalC > 0 ? fmtDA(totalC) : "—", accent: T.ink },
      ].map(({ label: l, value, accent }) => (
        <div key={l} style={{ flex: 1, padding: "18px 20px", background: T.surface }}>
          <p style={{ margin: "0 0 4px", fontSize: 9, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{l}</p>
          <p style={{ margin: 0, fontSize: 18, fontFamily: mono, fontWeight: 800, color: accent }}>{value}</p>
        </div>
      ))}
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────

export default function RealisationPage() {
  const toast = useToast();
  const [period, setPeriod]           = useState<Period>("1 Mois");
  const [customRange, setCustomRange] = useState({ du: "", au: "" });
  const [selectedDepts, setSelectedDepts] = useState<number[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const { data: departments = [] }  = useQuery<Department[]>({ queryKey: ["departments"],          queryFn: api.departments.list });
  const { data: sessions = [] }     = useQuery<Session[]>({ queryKey: ["sessions"],               queryFn: api.sessions.list });
  const { data: programs = [] }     = useQuery<RecurringProgram[]>({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: attendances = [] }  = useQuery<SessionAttendance[]>({ queryKey: ["session-attendances"], queryFn: api.sessionAttendances.list });
  const { data: employees = [] }    = useQuery<Employee[]>({ queryKey: ["employees"],             queryFn: api.employees.list });
  const { data: assignments = [] }  = useQuery<TrainingAssignment[]>({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: histories = [] }    = useQuery<TrainingHistory[]>({ queryKey: ["training-histories"], queryFn: api.trainingHistories.list });
  const { data: trainings = [], isLoading } = useQuery<Training[]>({ queryKey: ["trainings"],    queryFn: api.trainings.list });

  const range       = useMemo(() => getPeriodRange(period, customRange), [period, customRange]);
  const periodLabel = useMemo(() => getPeriodLabel(period, range), [period, range]);

  const rows = useMemo(() => {
    if (period === "Personnalisé" && (customRange.du.length < 10 || customRange.au.length < 10)) return [];
    const result: RealisationRow[] = [];
    const startTs = range.start.getTime();
    const endTs   = range.end.getTime();
    const programMap  = new Map(programs.map(p => [p.id, p]));
    const employeeMap = new Map(employees.map(e => [e.id, e]));
    const deptMap     = new Map(departments.map(d => [d.id, d]));

    sessions.forEach(s => {
      const sDate = new Date(s.date);
      if (sDate.getTime() < startTs || sDate.getTime() > endTs || s.status !== "completed") return;
      const prog = programMap.get(s.program_id);
      if (!prog) return;
      const sAttendances = attendances.filter(a => a.session_id === s.id && a.present);
      const deptsInSession = new Set(sAttendances.map(a => employeeMap.get(a.employee_id)?.department_id).filter(Boolean));
      deptsInSession.forEach(dId => {
        const dept = deptMap.get(dId as number);
        if (!dept) return;
        const count = sAttendances.filter(a => employeeMap.get(a.employee_id)?.department_id === dId).length;
        result.push({ departmentId: dId as number, departmentName: dept.name, title: prog.name, participants: count, hours: s.duration_minutes / 60, date: s.date, cost: 0 });
      });
    });

    const trainingMap = new Map(trainings.map(t => [t.id, t]));
    const asgnMap     = new Map(assignments.map(a => [a.id, a]));
    histories.forEach(h => {
      if (!h.completion_date || h.outcome !== "completed") return;
      const hDate = new Date(h.completion_date);
      if (hDate.getTime() < startTs || hDate.getTime() > endTs) return;
      const asgn = asgnMap.get(h.assignment_id);
      if (!asgn) return;
      const tr   = trainingMap.get(asgn.training_id);
      if (!tr) return;
      const dept = deptMap.get(asgn.department_id);
      if (!dept) return;
      const existing = result.find(r => r.departmentId === asgn.department_id && r.title === tr.title && r.date === h.completion_date);
      if (existing) { existing.participants += 1; }
      else { result.push({ departmentId: asgn.department_id, departmentName: dept.name, title: tr.title, participants: 1, hours: asgn.duration_days * 7, date: h.completion_date, cost: asgn.budget_override || 0 }); }
    });
    return result;
  }, [range, sessions, programs, attendances, employees, departments, assignments, histories, trainings, period, customRange]);

  const visibleDepts = useMemo(
    () => selectedDepts.length === 0 ? departments : departments.filter(d => selectedDepts.includes(d.id as number)),
    [departments, selectedDepts]
  );

  const groupedData = useMemo(() => {
    const groups: Record<number, RealisationRow[]> = {};
    visibleDepts.forEach(d => { groups[d.id as number] = rows.filter(r => r.departmentId === d.id); });
    return groups;
  }, [visibleDepts, rows]);

  const handleDateChange = (val: string, key: "du" | "au") => {
    const clean = val.replace(/\D/g, "").slice(0, 8);
    let masked = clean;
    if (clean.length >= 4) masked = `${clean.slice(0, 2)}/${clean.slice(2, 4)}/${clean.slice(4)}`;
    else if (clean.length >= 2) masked = `${clean.slice(0, 2)}/${clean.slice(2)}`;
    setCustomRange(prev => ({ ...prev, [key]: masked }));
  };

  const confirmExport = () => {
    const wb   = XLSXStyle.utils.book_new();
    const year = new Date().getFullYear();
    const grayFill  = { patternType: "solid", fgColor: { rgb: "D9D9D9" } };
    const lgrayFill = { patternType: "solid", fgColor: { rgb: "EBEBEB" } };
    const titleStyle  = { fill: grayFill,  font: { bold: true }, alignment: { horizontal: "center", vertical: "center" } };
    const headerStyle = { fill: grayFill,  font: { bold: true }, alignment: { horizontal: "center", vertical: "center", wrapText: true } };
    const dataGray    = { fill: lgrayFill, alignment: { horizontal: "center", vertical: "center" } };
    const dataPlain   = { alignment: { vertical: "center" } };
    const dataCtr     = { alignment: { horizontal: "center", vertical: "center" } };
    const totalStyle  = { fill: grayFill,  font: { bold: true }, alignment: { vertical: "center" } };
    const totalCtr    = { fill: grayFill,  font: { bold: true }, alignment: { horizontal: "center", vertical: "center" } };

    visibleDepts.forEach(dept => {
      const deptRows = groupedData[dept.id as number] || [];
      const ws: Record<string, any> = {};
      ws["A1"] = { t: "s", v: `REALISATION MENSUELLE DE FORMATION ${year}`, s: titleStyle };
      ["B1","C1","D1","E1"].forEach(a => { ws[a] = { t: "z", s: titleStyle }; });
      ws["A2"] = { t: "s", v: periodLabel, s: titleStyle };
      ["B2","C2","D2","E2"].forEach(a => { ws[a] = { t: "z", s: titleStyle }; });
      ws["A3"] = { t: "s", v: dept.name.toUpperCase(), s: titleStyle };
      ["B3","C3","D3","E3"].forEach(a => { ws[a] = { t: "z", s: titleStyle }; });
      ws["A4"] = { t: "s", v: "INTITULE DE FORMATION",   s: headerStyle };
      ws["B4"] = { t: "s", v: "NOMBRE PARTICIPANTS",     s: headerStyle };
      ws["C4"] = { t: "s", v: "NOMBRE HEURES",           s: headerStyle };
      ws["D4"] = { t: "s", v: "DATE DE DEROULEMENT",     s: headerStyle };
      ws["E4"] = { t: "s", v: "COUT DE LA FORMATION",    s: headerStyle };
      deptRows.forEach((r, i) => {
        const row = 5 + i;
        ws[`A${row}`] = { t: "s", v: r.title,         s: dataPlain };
        ws[`B${row}`] = { t: "n", v: r.participants,  s: dataGray  };
        ws[`C${row}`] = { t: "n", v: r.hours,         s: dataCtr   };
        ws[`D${row}`] = { t: "s", v: fmtDate(r.date), s: dataGray  };
        ws[`E${row}`] = { t: "n", v: r.cost,          s: dataPlain };
      });
      const totalRow = 5 + deptRows.length;
      ws[`A${totalRow}`] = { t: "s", v: "TOTAL", s: totalStyle };
      ws[`B${totalRow}`] = { t: "n", v: deptRows.reduce((s, r) => s + r.participants, 0), s: totalCtr };
      ws[`C${totalRow}`] = { t: "n", v: deptRows.reduce((s, r) => s + r.hours, 0), s: totalCtr };
      ws[`D${totalRow}`] = { t: "s", v: "", s: totalStyle };
      ws[`E${totalRow}`] = { t: "n", v: deptRows.reduce((s, r) => s + r.cost, 0), s: totalStyle };
      ws["!ref"]    = `A1:E${totalRow}`;
      ws["!merges"] = [{ s:{r:0,c:0}, e:{r:0,c:4} }, { s:{r:1,c:0}, e:{r:1,c:4} }, { s:{r:2,c:0}, e:{r:2,c:4} }];
      ws["!cols"]   = [{ wch: 45 }, { wch: 20 }, { wch: 15 }, { wch: 22 }, { wch: 20 }];
      ws["!rows"]   = [{ hpt: 20 }, { hpt: 18 }, { hpt: 18 }, { hpt: 30 }, ...Array(deptRows.length + 1).fill({ hpt: 16 })];
      XLSXStyle.utils.book_append_sheet(wb, ws as XLSXStyle.WorkSheet, dept.name.replace(/[/\\?*[\]]/g, "").slice(0, 31));
    });

    const filename = `Realisation_${periodLabel.replace(/\s/g, "_")}.xlsx`;
    try {
      XLSXStyle.writeFile(wb, filename);
      toast.success("Rapport Exporté", { description: `${filename} généré avec succès.`, kicker: "SYSTÈME" });
    } catch (err) {
      toast.error("Échec de l'export", { description: err instanceof Error ? err.message : "Impossible de générer le fichier Excel.", kicker: "SYSTÈME" });
    }
    setIsPreviewOpen(false);
  };

  return (
    <div style={{ paddingBottom: 100 }}>
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div style={{ padding: "24px 0 48px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 24 }}>
          <div>
            <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
              Réalisation <span style={{ fontStyle: "italic", color: T.primary }}>Mensuelle</span>
            </h1>
            <p style={{ color: T.ink2, fontSize: 18, marginTop: 16, maxWidth: 600, lineHeight: 1.6 }}>
              Formations réalisées par période et par direction — suivi participants, heures et coûts.
            </p>
          </div>
          <div style={{ paddingTop: 8 }}>
            <ExportButton label="Exporter Excel" primary="#dc143c" onClick={() => setIsPreviewOpen(true)} />
          </div>
        </div>
      </div>

      {/* ── Filters bar ───────────────────────────────────────────────────── */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {/* Period tabs */}
          <div style={{ display: "flex", background: T.elevated, padding: 4, borderRadius: 14, border: `1px solid ${T.border}`, gap: 2 }}>
            {PERIOD_OPTS.map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{
                padding: "7px 16px", borderRadius: 10, border: "none", cursor: "pointer",
                fontSize: 11, fontFamily: mono, fontWeight: 800, letterSpacing: "0.07em", textTransform: "uppercase",
                transition: "all 180ms",
                background: period === p ? T.primary : "transparent",
                color:      period === p ? "#fff" : T.ink2,
              }}>
                {p}
              </button>
            ))}
          </div>

          {/* Custom date inputs */}
          <AnimatePresence>
            {period === "Personnalisé" && (
              <motion.div
                initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 14px", background: T.elevated, borderRadius: 12, border: `1px solid ${T.border}` }}
              >
                <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: T.muted, textTransform: "uppercase" }}>Du</span>
                <input value={customRange.du} onChange={e => handleDateChange(e.target.value, "du")} placeholder="DD/MM/YYYY"
                  style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontFamily: mono, fontSize: 13, width: 120, outline: "none", background: "#fff" }} />
                <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: T.muted, textTransform: "uppercase" }}>Au</span>
                <input value={customRange.au} onChange={e => handleDateChange(e.target.value, "au")} placeholder="DD/MM/YYYY"
                  style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontFamily: mono, fontSize: 13, width: 120, outline: "none", background: "#fff" }} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Dept filter */}
          <div style={{ marginLeft: "auto" }}>
            <DeptMultiSelect departments={departments} value={selectedDepts} onChange={setSelectedDepts} />
          </div>
        </div>

        {/* Period label */}
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 800, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>Période active</span>
          <span style={{ fontSize: 11, fontFamily: mono, fontWeight: 700, color: T.primary, padding: "2px 10px", borderRadius: 6, background: "color-mix(in srgb, var(--primary) 8%, transparent)", border: `1px solid color-mix(in srgb, var(--primary) 20%, transparent)` }}>
            {periodLabel}
          </span>
          <span style={{ fontSize: 11, fontFamily: mono, color: T.muted }}>
            · {rows.length} formation{rows.length !== 1 ? "s" : ""} réalisée{rows.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* ── Stat bar ──────────────────────────────────────────────────────── */}
      {!isLoading && <StatBar rows={rows} label={periodLabel} />}

      {/* ── Content ───────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ padding: 60, textAlign: "center", color: T.muted, fontSize: 14, fontFamily: sans }}>
          Chargement des données…
        </div>
      ) : (
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, overflow: "hidden" }}>
          {visibleDepts.map((dept, i) => {
            const deptRows = groupedData[dept.id as number] || [];
            return (
              <React.Fragment key={dept.id}>
                {i > 0 && <hr style={{ border: "none", borderTop: `1px solid ${T.border}`, margin: 0 }} />}
                <div style={{ padding: 28 }}>
                  <DepartmentBlock dept={dept} rows={deptRows} />
                </div>
              </React.Fragment>
            );
          })}
          {visibleDepts.length === 0 && (
            <div style={{ padding: 60, textAlign: "center" }}>
              <p style={{ margin: 0, color: T.muted, fontSize: 14, fontStyle: "italic" }}>Aucune direction sélectionnée.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Export preview modal ──────────────────────────────────────────── */}
      <AnimatePresence>
        {isPreviewOpen && (
          <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsPreviewOpen(false)}
              style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(8px)" }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 16 }}
              style={{ position: "relative", width: "100%", maxWidth: 1000, maxHeight: "85vh", background: "#fff", borderRadius: 32, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.2)", border: `1px solid ${T.border}` }}
            >
              {/* Modal header */}
              <div style={{ padding: "28px 36px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ fontFamily: serif, fontSize: 28, margin: 0, color: T.ink }}>Aperçu de l'export</h3>
                  <p style={{ margin: "4px 0 0", color: T.muted, fontSize: 13, fontFamily: sans }}>
                    Vérifiez les données avant de générer le fichier Excel — <strong style={{ color: T.primary }}>{periodLabel}</strong>
                  </p>
                </div>
                <button onClick={() => setIsPreviewOpen(false)} style={{ background: T.elevated, border: `1px solid ${T.border}`, borderRadius: "50%", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: T.muted }}>
                  <X size={18} />
                </button>
              </div>

              {/* Modal body */}
              <div style={{ padding: 32, overflowY: "auto", background: "#f9fafb", flex: 1 }}>
                <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${T.border}`, overflow: "hidden" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead style={{ background: "#f3f4f6" }}>
                      <tr>
                        <Th>Formation</Th>
                        <Th align="center">Part.</Th>
                        <Th align="center">Heures</Th>
                        <Th align="center">Date</Th>
                        <Th align="right">Coût</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleDepts.map(dept => {
                        const deptRows = groupedData[dept.id as number] || [];
                        return (
                          <React.Fragment key={dept.id}>
                            <tr style={{ background: "rgba(0,0,0,0.02)" }}>
                              <td colSpan={5} style={{ padding: "10px 20px", fontWeight: 800, fontSize: 11, fontFamily: mono, color: T.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                {dept.name}
                              </td>
                            </tr>
                            {deptRows.length === 0 ? (
                              <tr><td colSpan={5} style={{ padding: "10px 20px", color: T.muted, fontStyle: "italic", fontFamily: sans, fontSize: 12 }}>Aucune donnée</td></tr>
                            ) : deptRows.map((r, i) => (
                              <tr key={i} style={{ borderBottom: `1px solid ${T.border}22` }}>
                                <Td>{r.title}</Td>
                                <Td align="center">{r.participants}</Td>
                                <Td align="center">{r.hours}h</Td>
                                <Td align="center">{fmtDate(r.date)}</Td>
                                <Td align="right">{fmtNum(r.cost)} DA</Td>
                              </tr>
                            ))}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal footer */}
              <div style={{ padding: "20px 36px", borderTop: `1px solid ${T.border}`, display: "flex", justifyContent: "flex-end", gap: 12, background: "#fff" }}>
                <Button variant="secondary" onClick={() => setIsPreviewOpen(false)}>Annuler</Button>
                <ExportButton label="Confirmer & Générer Excel" primary="#dc143c" onClick={confirmExport} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── DeptMultiSelect ──────────────────────────────────────────────────────────

const DeptMultiSelect: React.FC<{ departments: Department[]; value: number[]; onChange: (v: number[]) => void }> = ({ departments, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button onClick={() => setOpen(o => !o)} style={{
        display: "flex", alignItems: "center", gap: 8, padding: "7px 16px", borderRadius: 10,
        border: `1px solid ${value.length > 0 ? T.primary + "44" : T.border}`,
        background: value.length > 0 ? "color-mix(in srgb, var(--primary) 6%, transparent)" : "transparent",
        cursor: "pointer", fontFamily: mono, fontSize: 11, fontWeight: 800,
        color: value.length > 0 ? T.primary : T.ink2,
        textTransform: "uppercase", letterSpacing: "0.07em", transition: "all 180ms",
      }}>
        <Building2 size={13} />
        {value.length === 0 ? "Toutes les directions" : `${value.length} direction${value.length > 1 ? "s" : ""}`}
        <ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 250ms" }} />
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 100, background: "#fff", border: `1px solid ${T.border}`, borderRadius: 14, padding: 8, minWidth: 240, maxHeight: 320, overflowY: "auto", boxShadow: "0 12px 32px rgba(0,0,0,0.12)" }}>
          {value.length > 0 && (
            <button onClick={() => onChange([])} style={{ width: "100%", padding: "7px 12px", marginBottom: 6, borderRadius: 8, border: "none", background: "color-mix(in srgb, var(--primary) 8%, transparent)", color: T.primary, cursor: "pointer", fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", textAlign: "left" }}>
              Tout déselectionner
            </button>
          )}
          {departments.map(d => {
            const checked = value.includes(d.id as number);
            return (
              <label key={d.id} onClick={() => onChange(checked ? value.filter(v => v !== d.id) : [...value, d.id as number])}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: checked ? "color-mix(in srgb, var(--primary) 5%, transparent)" : "transparent", transition: "background 140ms" }}>
                <div style={{ width: 18, height: 18, borderRadius: 5, flexShrink: 0, border: `1.5px solid ${checked ? T.primary : T.border}`, background: checked ? T.primary : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 140ms" }}>
                  {checked && <Check size={11} color="#fff" />}
                </div>
                <span style={{ fontFamily: sans, fontSize: 13, color: T.ink }}>{d.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─── tiny table helpers ───────────────────────────────────────────────────────

const Th: React.FC<{ children: React.ReactNode; align?: "left" | "center" | "right" }> = ({ children, align = "left" }) => (
  <th style={{ padding: "14px 20px", textAlign: align, fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted }}>
    {children}
  </th>
);

const Td: React.FC<{ children: React.ReactNode; align?: "left" | "center" | "right" }> = ({ children, align = "left" }) => (
  <td style={{ padding: "11px 20px", textAlign: align, fontFamily: sans, fontSize: 13, color: T.ink }}>
    {children}
  </td>
);

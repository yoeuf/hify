import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Building2,
  ChevronDown,
  Check,
  X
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
  Employee
} from "@hify/shared";

// ─── types ──────────────────────────────────────────────────────────────────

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

// ─── helpers ────────────────────────────────────────────────────────────────

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: "easeOut" }
};

const fmtDate = (iso: string) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const fmtNum = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);

const getPeriodRange = (period: Period, customRange: { du: string; au: string }) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  let start = new Date(year, month, 1);
  let end = new Date(year, month + 1, 0);

  if (period === "1 Mois") {
    start = new Date(year, month, 1);
    end = new Date(year, month + 1, 0);
  } else if (period === "3 Mois") {
    const trimester = Math.floor(month / 3);
    start = new Date(year, trimester * 3, 1);
    end = new Date(year, (trimester + 1) * 3, 0);
  } else if (period === "6 Mois") {
    const semester = Math.floor(month / 6);
    start = new Date(year, semester * 6, 1);
    end = new Date(year, (semester + 1) * 6, 0);
  } else if (period === "1 An") {
    start = new Date(year, 0, 1);
    end = new Date(year, 11, 31);
  } else if (period === "Personnalisé") {
    const [d1, m1, y1] = customRange.du.split("/").map(Number);
    const [d2, m2, y2] = customRange.au.split("/").map(Number);
    if (y1 && y2) {
      start = new Date(y1, m1 - 1, d1);
      end = new Date(y2, m2 - 1, d2);
    }
  }

  return { start, end };
};

const getPeriodLabel = (period: Period, range: { start: Date; end: Date }) => {
  if (period === "1 Mois") {
    return range.start.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).toUpperCase();
  }
  if (period === "3 Mois") {
    const t = Math.floor(range.start.getMonth() / 3) + 1;
    return `T${t} ${range.start.getFullYear()}`;
  }
  if (period === "6 Mois") {
    const s = Math.floor(range.start.getMonth() / 6) + 1;
    return `S${s} ${range.start.getFullYear()}`;
  }
  if (period === "1 An") {
    return `ANNÉE ${range.start.getFullYear()}`;
  }
  return `${fmtDate(range.start.toISOString())} - ${fmtDate(range.end.toISOString())}`;
};

// ─── main component ──────────────────────────────────────────────────────────

export default function RealisationPage() {
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("1 Mois");
  const [customRange, setCustomRange] = useState({ du: "", au: "" });
  const [selectedDepts, setSelectedDepts] = useState<number[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  // Data queries
  const { data: departments = [] } = useQuery<Department[]>({ queryKey: ["departments"], queryFn: api.departments.list });
  const { data: sessions = [] } = useQuery<Session[]>({ queryKey: ["sessions"], queryFn: api.sessions.list });
  const { data: programs = [] } = useQuery<RecurringProgram[]>({ queryKey: ["recurring-programs"], queryFn: api.recurringPrograms.list });
  const { data: attendances = [] } = useQuery<SessionAttendance[]>({ queryKey: ["session-attendances"], queryFn: api.sessionAttendances.list });
  const { data: employees = [] } = useQuery<Employee[]>({ queryKey: ["employees"], queryFn: api.employees.list });
  const { data: assignments = [] } = useQuery<TrainingAssignment[]>({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: histories = [] } = useQuery<TrainingHistory[]>({ queryKey: ["training-histories"], queryFn: api.trainingHistories.list });
  const { data: trainings = [] } = useQuery<Training[]>({ queryKey: ["trainings"], queryFn: api.trainings.list });

  const range = useMemo(() => getPeriodRange(period, customRange), [period, customRange]);
  const periodLabel = useMemo(() => getPeriodLabel(period, range), [period, range]);

  const rows = useMemo(() => {
    if (period === "Personnalisé" && (customRange.du.length < 10 || customRange.au.length < 10)) return [];

    const result: RealisationRow[] = [];
    const startTs = range.start.getTime();
    const endTs = range.end.getTime();

    const programMap = new Map(programs.map(p => [p.id, p]));
    const employeeMap = new Map(employees.map(e => [e.id, e]));
    const deptMap = new Map(departments.map(d => [d.id, d]));

    sessions.forEach(s => {
      const sDate = new Date(s.date);
      if (sDate.getTime() < startTs || sDate.getTime() > endTs) return;
      if (s.status !== "completed") return;

      const prog = programMap.get(s.program_id);
      if (!prog) return;

      const sAttendances = attendances.filter(a => a.session_id === s.id && a.present);
      const deptsInSession = new Set(sAttendances.map(a => employeeMap.get(a.employee_id)?.department_id).filter(Boolean));

      deptsInSession.forEach(dId => {
        const dept = deptMap.get(dId as number);
        if (!dept) return;

        const count = sAttendances.filter(a => employeeMap.get(a.employee_id)?.department_id === dId).length;
        result.push({
          departmentId: dId as number,
          departmentName: dept.name,
          title: prog.name,
          participants: count,
          hours: s.duration_minutes / 60,
          date: s.date,
          cost: 0
        });
      });
    });

    const trainingMap = new Map(trainings.map(t => [t.id, t]));
    const asgnMap = new Map(assignments.map(a => [a.id, a]));

    histories.forEach(h => {
      if (!h.completion_date || h.outcome !== "completed") return;
      const hDate = new Date(h.completion_date);
      if (hDate.getTime() < startTs || hDate.getTime() > endTs) return;

      const asgn = asgnMap.get(h.assignment_id);
      if (!asgn) return;

      const tr = trainingMap.get(asgn.training_id);
      if (!tr) return;

      const dept = deptMap.get(asgn.department_id);
      if (!dept) return;

      const existing = result.find(r => 
        r.departmentId === asgn.department_id && 
        r.title === tr.title && 
        r.date === h.completion_date
      );

      if (existing) {
        existing.participants += 1;
      } else {
        result.push({
          departmentId: asgn.department_id,
          departmentName: dept.name,
          title: tr.title,
          participants: 1,
          hours: asgn.duration_days * 7,
          date: h.completion_date,
          cost: asgn.budget_override || 0
        });
      }
    });

    return result;
  }, [range, sessions, programs, attendances, employees, departments, assignments, histories, trainings, period, customRange]);

  const filteredDepartments = useMemo(() => {
    if (selectedDepts.length === 0) return departments;
    return departments.filter(d => selectedDepts.includes(d.id as number));
  }, [departments, selectedDepts]);

  const groupedData = useMemo(() => {
    const groups: Record<number, RealisationRow[]> = {};
    filteredDepartments.forEach(d => {
      groups[d.id as number] = rows.filter(r => r.departmentId === d.id);
    });
    return groups;
  }, [filteredDepartments, rows]);

  const handleDateChange = (val: string, key: "du" | "au") => {
    const clean = val.replace(/\D/g, "").slice(0, 8);
    let masked = clean;
    if (clean.length >= 4) masked = `${clean.slice(0, 2)}/${clean.slice(2, 4)}/${clean.slice(4)}`;
    else if (clean.length >= 2) masked = `${clean.slice(0, 2)}/${clean.slice(2)}`;
    setCustomRange(prev => ({ ...prev, [key]: masked }));
  };

  const handleExport = () => {
    setIsPreviewOpen(true);
  };

  const confirmExport = () => {
    const wb = XLSXStyle.utils.book_new();
    const year = new Date().getFullYear();

    const grayFill   = { patternType: "solid", fgColor: { rgb: "D9D9D9" } };
    const lgrayFill  = { patternType: "solid", fgColor: { rgb: "EBEBEB" } };

    const titleStyle  = { fill: grayFill,  font: { bold: true }, alignment: { horizontal: "center", vertical: "center" } };
    const headerStyle = { fill: grayFill,  font: { bold: true }, alignment: { horizontal: "center", vertical: "center", wrapText: true } };
    const dataGray    = { fill: lgrayFill, alignment: { horizontal: "center", vertical: "center" } };
    const dataPlain   = { alignment: { vertical: "center" } };
    const dataCtr     = { alignment: { horizontal: "center", vertical: "center" } };
    const totalStyle  = { fill: grayFill,  font: { bold: true }, alignment: { vertical: "center" } };
    const totalCtr    = { fill: grayFill,  font: { bold: true }, alignment: { horizontal: "center", vertical: "center" } };

    filteredDepartments.forEach(dept => {
      const deptRows = groupedData[dept.id as number] || [];
      const ws: Record<string, any> = {};

      ws["A1"] = { t: "s", v: `REALISATION MENSUELLE DE FORMATION ${year}`, s: titleStyle };
      ["B1","C1","D1","E1"].forEach(a => { ws[a] = { t: "z", s: titleStyle }; });

      ws["A2"] = { t: "s", v: periodLabel, s: titleStyle };
      ["B2","C2","D2","E2"].forEach(a => { ws[a] = { t: "z", s: titleStyle }; });

      ws["A3"] = { t: "s", v: dept.name.toUpperCase(), s: titleStyle };
      ["B3","C3","D3","E3"].forEach(a => { ws[a] = { t: "z", s: titleStyle }; });

      ws["A4"] = { t: "s", v: "INTITULE DE FORMATION",  s: headerStyle };
      ws["B4"] = { t: "s", v: "NOMBRE PARTICIPANTS",    s: headerStyle };
      ws["C4"] = { t: "s", v: "NOMBRE HEURES",          s: headerStyle };
      ws["D4"] = { t: "s", v: "DATE DE DEROULEMENT",    s: headerStyle };
      ws["E4"] = { t: "s", v: "COUT DE LAFORMATION",    s: headerStyle };

      deptRows.forEach((r, i) => {
        const row = 5 + i;
        ws[`A${row}`] = { t: "s", v: r.title,           s: dataPlain };
        ws[`B${row}`] = { t: "n", v: r.participants,    s: dataGray  };
        ws[`C${row}`] = { t: "n", v: r.hours,           s: dataCtr   };
        ws[`D${row}`] = { t: "s", v: fmtDate(r.date),   s: dataGray  };
        ws[`E${row}`] = { t: "n", v: r.cost,            s: dataPlain };
      });

      const totalRow = 5 + deptRows.length;
      const totalP = deptRows.reduce((s, r) => s + r.participants, 0);
      const totalH = deptRows.reduce((s, r) => s + r.hours, 0);
      const totalC = deptRows.reduce((s, r) => s + r.cost, 0);
      ws[`A${totalRow}`] = { t: "s", v: "TOTAL", s: totalStyle };
      ws[`B${totalRow}`] = { t: "n", v: totalP,  s: totalCtr   };
      ws[`C${totalRow}`] = { t: "n", v: totalH,  s: totalCtr   };
      ws[`D${totalRow}`] = { t: "s", v: "",       s: totalStyle };
      ws[`E${totalRow}`] = { t: "n", v: totalC,   s: totalStyle };

      ws["!ref"] = `A1:E${totalRow}`;
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 4 } },
        { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
      ];
      ws["!cols"] = [{ wch: 45 }, { wch: 20 }, { wch: 15 }, { wch: 22 }, { wch: 20 }];
      ws["!rows"] = [
        { hpt: 20 }, { hpt: 18 }, { hpt: 18 }, { hpt: 30 },
        ...Array(deptRows.length + 1).fill({ hpt: 16 }),
      ];

      const sheetName = dept.name.replace(/[/\\?*[\]]/g, "").slice(0, 31);
      XLSXStyle.utils.book_append_sheet(wb, ws as XLSXStyle.WorkSheet, sheetName);
    });

    const filename = `Realisation_${periodLabel.replace(/\s/g, "_")}.xlsx`;
    try {
      XLSXStyle.writeFile(wb, filename);
      toast.success("Rapport Exporté", {
        description: `Le fichier ${filename} a été généré avec succès.`,
        kicker: "SYSTÈME",
      });
    } catch (err) {
      toast.error("Échec de l'export", {
        description: err instanceof Error ? err.message : "Impossible de générer le fichier Excel.",
        kicker: "SYSTÈME",
      });
    }
    setIsPreviewOpen(false);
  };

  return (
    <motion.div 
      initial="initial" animate="animate" variants={fadeUp}
      style={{ padding: "40px 0", maxWidth: 1200, margin: "0 auto" }}
    >
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 60 }}>
        <div>
          <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, color: T.ink, margin: 0, fontWeight: 400 }}>
            Réalisation <span style={{ color: T.primary, fontStyle: "italic" }}>Mensuelle</span>
          </h1>
          <p style={{ fontFamily: sans, color: T.ink2, fontSize: 18, marginTop: 16 }}>
            Suivi des formations réalisées par période et par direction.
          </p>
        </div>
        <ExportButton 
          label="Exporter Excel"
          primary="#dc143c"
          onClick={handleExport}
        />
      </div>

      {/* Period Toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 40 }}>
        <div style={{ 
          display: "flex", background: "#f3f4f6", padding: 6, borderRadius: 14, 
          border: "1px solid rgba(0,0,0,0.05)", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.02)"
        }}>
          {(["1 Mois", "3 Mois", "6 Mois", "1 An", "Personnalisé"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer",
                fontFamily: sans, fontSize: 14, fontWeight: 600,
                background: period === p ? T.primary : "transparent",
                color: period === p ? "#fff" : T.muted,
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            >
              {p}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {period === "Personnalisé" && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              style={{ display: "flex", alignItems: "center", gap: 12 }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, textTransform: "uppercase" }}>Du</span>
                <input 
                  value={customRange.du} onChange={e => handleDateChange(e.target.value, "du")}
                  placeholder="DD/MM/YYYY"
                  style={{ 
                    padding: "10px 14px", borderRadius: 10, border: `1px solid ${T.border}`,
                    fontFamily: mono, fontSize: 13, width: 130, outline: "none", background: "#fff"
                  }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: mono, fontSize: 10, color: T.muted, textTransform: "uppercase" }}>Au</span>
                <input 
                  value={customRange.au} onChange={e => handleDateChange(e.target.value, "au")}
                  placeholder="DD/MM/YYYY"
                  style={{ 
                    padding: "10px 14px", borderRadius: 10, border: `1px solid ${T.border}`,
                    fontFamily: mono, fontSize: 13, width: 130, outline: "none", background: "#fff"
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ marginLeft: "auto" }}>
          <DeptMultiSelect 
            departments={departments} 
            value={selectedDepts} 
            onChange={setSelectedDepts} 
          />
        </div>
      </div>

      {/* Table Title Block */}
      <div style={{ textAlign: "center", marginBottom: 48 }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, fontWeight: 600, color: T.ink, margin: "0 0 8px" }}>
          REALISATION MENSUELLE DE FORMATION 2026
        </h2>
        <div style={{ 
          fontFamily: mono, fontSize: 14, color: T.primary, fontWeight: 700, 
          letterSpacing: "0.1em", textTransform: "uppercase" 
        }}>
          {periodLabel}
        </div>
      </div>

      {/* Realization Table */}
      <div style={{ border: `1px solid ${T.border}`, borderRadius: 20, overflow: "hidden", background: "#fff", boxShadow: "0 4px 24px rgba(0,0,0,0.03)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f9fafb", borderBottom: `2px solid ${T.border}` }}>
              <Th>Intitulé de formation</Th>
              <Th align="center">Nombre participants</Th>
              <Th align="center">Nombre heures</Th>
              <Th align="center">Date de déroulement</Th>
              <Th align="right">Coût de la formation</Th>
            </tr>
          </thead>
          <tbody>
            {filteredDepartments.map(dept => {
              const deptRows = groupedData[dept.id as number] || [];
              const totalP = deptRows.reduce((s, r) => s + r.participants, 0);
              const totalH = deptRows.reduce((s, r) => s + r.hours, 0);
              const totalC = deptRows.reduce((s, r) => s + r.cost, 0);

              return (
                <React.Fragment key={dept.id}>
                  {/* Dept Header Row */}
                  <tr style={{ background: "#f3f4f6" }}>
                    <td colSpan={5} style={{ padding: "16px 24px", fontFamily: sans, fontSize: 13, fontWeight: 800, color: T.ink, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      {dept.name}
                    </td>
                  </tr>

                  {/* Data Rows */}
                  {deptRows.length === 0 ? (
                    <tr>
                      <Td>—</Td>
                      <Td align="center">—</Td>
                      <Td align="center">—</Td>
                      <Td align="center">—</Td>
                      <Td align="right">—</Td>
                    </tr>
                  ) : (
                    deptRows.map((r, i) => (
                      <tr key={i} style={{ borderBottom: i === deptRows.length - 1 ? "none" : `1px solid ${T.border}33` }}>
                        <Td>{r.title}</Td>
                        <Td align="center">{r.participants}</Td>
                        <Td align="center">{r.hours}h</Td>
                        <Td align="center">{fmtDate(r.date)}</Td>
                        <Td align="right">{r.cost > 0 ? `${fmtNum(r.cost)} DA` : "0 DA"}</Td>
                      </tr>
                    ))
                  )}

                  {/* Dept Totals Row */}
                  <tr style={{ borderTop: `2px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
                    <td style={{ padding: "14px 24px", fontFamily: sans, fontSize: 13, fontWeight: 800, color: T.ink }}>
                      TOTAL {dept.name.toUpperCase()}
                    </td>
                    <td style={{ padding: "14px 24px", textAlign: "center", fontFamily: mono, fontSize: 13, fontWeight: 800, color: T.ink }}>{totalP}</td>
                    <td style={{ padding: "14px 24px", textAlign: "center", fontFamily: mono, fontSize: 13, fontWeight: 800, color: T.ink }}>{totalH}h</td>
                    <td style={{ padding: "14px 24px" }}></td>
                    <td style={{ padding: "14px 24px", textAlign: "right", fontFamily: mono, fontSize: 13, fontWeight: 800, color: T.ink }}>{fmtNum(totalC)} DA</td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Export Preview Modal */}
      <AnimatePresence>
        {isPreviewOpen && (
          <div style={{ 
            position: "fixed", inset: 0, zIndex: 1000, display: "flex", 
            alignItems: "center", justifyContent: "center", padding: 20 
          }}>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsPreviewOpen(false)}
              style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(8px)" }}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              style={{ 
                position: "relative", width: "100%", maxWidth: 1000, maxHeight: "85vh", 
                background: "#fff", borderRadius: 32, overflow: "hidden", display: "flex", flexDirection: "column",
                boxShadow: "0 24px 64px rgba(0,0,0,0.2)", border: `1px solid ${T.border}`
              }}
            >
              {/* Modal Header */}
              <div style={{ padding: "32px 40px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ fontFamily: serif, fontSize: 32, margin: 0, color: T.ink }}>Aperçu de l'export</h3>
                  <p style={{ margin: "4px 0 0", color: T.muted, fontSize: 14 }}>Vérifiez les données avant de générer le fichier Excel final.</p>
                </div>
                <button onClick={() => setIsPreviewOpen(false)} style={{ background: "#f3f4f6", border: "none", borderRadius: "50%", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: T.muted }}>
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body (Table Preview) */}
              <div style={{ padding: 40, overflowY: "auto", background: "#f9fafb", flex: 1 }}>
                <div style={{ background: "#fff", borderRadius: 20, border: `1px solid ${T.border}`, overflow: "hidden" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead style={{ background: "#f3f4f6" }}>
                      <tr>
                        <Th>FORMATION</Th>
                        <Th align="center">PART.</Th>
                        <Th align="center">HEURES</Th>
                        <Th align="center">DATE</Th>
                        <Th align="right">COÛT</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDepartments.map(dept => {
                        const deptRows = groupedData[dept.id as number] || [];
                        return (
                          <React.Fragment key={dept.id}>
                            <tr style={{ background: "rgba(0,0,0,0.02)" }}>
                              <td colSpan={5} style={{ padding: "10px 20px", fontWeight: 800, fontSize: 11, color: T.muted, textTransform: "uppercase" }}>{dept.name}</td>
                            </tr>
                            {deptRows.length === 0 ? (
                              <tr><td colSpan={5} style={{ padding: "10px 20px", color: T.muted, fontStyle: "italic" }}>Aucune donnée</td></tr>
                            ) : (
                              deptRows.map((r, i) => (
                                <tr key={i} style={{ borderBottom: `1px solid ${T.border}22` }}>
                                  <td style={{ padding: "10px 20px" }}>{r.title}</td>
                                  <td style={{ padding: "10px 20px", textAlign: "center" }}>{r.participants}</td>
                                  <td style={{ padding: "10px 20px", textAlign: "center" }}>{r.hours}h</td>
                                  <td style={{ padding: "10px 20px", textAlign: "center" }}>{fmtDate(r.date)}</td>
                                  <td style={{ padding: "10px 20px", textAlign: "right" }}>{fmtNum(r.cost)} DA</td>
                                </tr>
                              ))
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal Footer */}
              <div style={{ padding: "24px 40px", borderTop: `1px solid ${T.border}`, display: "flex", justifyContent: "flex-end", gap: 16, background: "#fff" }}>
                <Button variant="secondary" onClick={() => setIsPreviewOpen(false)}>Annuler</Button>
                <ExportButton 
                  label="Confirmer & Générer Excel"
                  primary="#dc143c"
                  onClick={confirmExport}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── DeptMultiSelect ──────────────────────────────────────────────────────────

const DeptMultiSelect: React.FC<{ departments: Department[]; value: number[]; onChange: (v:number[])=>void }> = ({ departments, value, onChange }) => {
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
      <button 
        onClick={() => setOpen(o => !o)} 
        style={{ 
          display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, 
          border: `1px solid ${value.length > 0 ? T.primary + "44" : "rgba(0,0,0,0.08)"}`, 
          background: value.length > 0 ? "rgba(228,36,28,0.04)" : "rgba(255,255,255,0.4)", 
          backdropFilter: "blur(4px)", cursor: "pointer", fontFamily: sans, fontSize: 13, 
          fontWeight: 600, color: value.length > 0 ? T.primary : T.muted, transition: "all 200ms" 
        }}
      >
        <Building2 size={14} />
        {value.length === 0 ? "Toutes les directions" : `${value.length} direction${value.length > 1 ? "s" : ""}`}
        <ChevronDown size={13} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 250ms cubic-bezier(0.34,1.56,0.64,1)" }} />
      </button>
      {open && (
        <div style={{ position:"absolute", top:"calc(100% + 6px)", right:0, zIndex:100, background:"#fff", border:`1px solid ${T.border}`, borderRadius:14, padding:8, minWidth:240, maxHeight:320, overflowY:"auto", boxShadow:"0 12px 32px rgba(0,0,0,0.12)" }}>
          {value.length > 0 && (
            <button 
              onClick={()=>onChange([])} 
              style={{ width:"100%", padding:"8px 12px", marginBottom:6, borderRadius:8, border:"none", background:"rgba(228,36,28,0.06)", color:T.primary, cursor:"pointer", fontFamily:sans, fontSize:12, fontWeight:700, textTransform:"uppercase", textAlign:"left" }}
            >
              Tout déselectionner
            </button>
          )}
          {departments.map(d=>{
            const checked = value.includes(d.id as number);
            return (
              <label key={d.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:8, cursor:"pointer", background:checked?"rgba(228,36,28,0.05)":"transparent", transition:"background 140ms" }}
                onClick={()=>onChange(checked?value.filter(v=>v!==d.id):[...value,d.id as number])}>
                <div style={{ width:18, height:18, borderRadius:5, flexShrink:0, border:`1.5px solid ${checked?T.primary:T.border}`, background:checked?T.primary:"transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 140ms" }}>
                  {checked && <Check size={12} color="#fff"/>}
                </div>
                <span style={{ fontFamily:sans, fontSize:14, color:T.ink }}>{d.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ─── tiny components ─────────────────────────────────────────────────────────

const Th: React.FC<{ children: React.ReactNode; align?: "left" | "center" | "right" }> = ({ children, align = "left" }) => (
  <th style={{ 
    padding: "18px 24px", textAlign: align, fontFamily: sans, fontSize: 11, 
    fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted 
  }}>
    {children}
  </th>
);

const Td: React.FC<{ children: React.ReactNode; align?: "left" | "center" | "right" }> = ({ children, align = "left" }) => (
  <td style={{ 
    padding: "14px 24px", textAlign: align, fontFamily: sans, fontSize: 14, color: T.ink 
  }}>
    {children}
  </td>
);

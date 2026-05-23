import React, { useState, useMemo } from "react";
import { normalize } from "../../utils/normalize";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart2, Building2, Check, ChevronLeft,
  Download, GraduationCap, Loader2, Search,
  TrendingDown, TrendingUp, Minus,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { api } from "../../lib/api";
import type { TrainingAssignment, Department } from "@hify/shared";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { SearchableSelect } from "../../components/ui/SearchableSelect";
import { useTranslation } from "l_i18n";
import { useToast } from "../../components/ui/toast-tsx";
import { Money } from "../../components/ui/Money";

// ─── Types ────────────────────────────────────────────────────────────────────

type CategoryFilter = "all" | "specific" | "common";

interface ReportRow {
  assignment: TrainingAssignment;
  trainingTitle: string;
  trainingCategory: "specific" | "common";
  trainingInternal: boolean;
  department: Department;
  participants: number;
  prevAssignment?: TrainingAssignment;
  prevParticipants?: number;
}

interface DeptSection {
  department: Department;
  rows: ReportRow[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtDA = (n: number, locale: string) =>
  new Intl.NumberFormat(locale === "fr" ? "fr-DZ" : "en-US", { maximumFractionDigits: 0 }).format(n) + " DA";

function Delta({ curr, prev }: { curr: number; prev?: number }) {
  if (prev == null) return null;
  const d = curr - prev;
  if (d > 0) return <TrendingUp size={12} style={{ color: "var(--danger)" }} />;
  if (d < 0) return <TrendingDown size={12} style={{ color: "var(--color-ok)" }} />;
  return <Minus size={12} style={{ color: "var(--text-muted)" }} />;
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Text variant="small" className="opacity-60 shrink-0">{label}</Text>
      <div>{children}</div>
    </div>
  );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────

function StatTile({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <Card variant="magic">
      <Card.Content>
        <Stack gap={8}>
          <Text variant="small">{label}</Text>
          <p className="text-2xl font-bold tracking-tight font-mono" style={{ color: accent ?? "var(--text-main)" }}>
            {value}
          </p>
        </Stack>
      </Card.Content>
    </Card>
  );
}

// ─── Report row ───────────────────────────────────────────────────────────────

function ReportRowComp({ row }: { row: ReportRow }) {
  const { t, language } = useTranslation("reports");
  const isNew = row.prevAssignment == null;
  const partDiff = row.prevParticipants != null ? row.participants - row.prevParticipants : null;
  const currReal = row.assignment.realized_budget;
  const prevReal = row.prevAssignment?.realized_budget;
  const budgDiff = currReal != null && prevReal != null ? currReal - prevReal : null;

  return (
    <Card variant="normal">
      <div className="p-4 flex items-center gap-6 flex-wrap">
        {/* Name */}
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <div className={`w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center ${
            row.trainingCategory === "specific"
              ? "bg-[var(--primary-soft)] text-[var(--accent-crimson)]"
              : "bg-[var(--color-ok-soft)] text-[var(--color-ok)]"
          }`}>
            <GraduationCap size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Text weight={600} className="truncate leading-tight">{row.trainingTitle}</Text>
              {isNew && (
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 shrink-0">
                  {t("report.new")}
                </Badge>
              )}
              <Badge variant={row.trainingInternal ? "default" : "outline"} className="text-[9px] px-1.5 py-0 shrink-0">
                {row.trainingInternal ? t("labels.internal") : t("labels.external")}
              </Badge>
            </div>
            <Text variant="muted" className="text-[10px] font-mono">{row.assignment.duration_days}j</Text>
          </div>
        </div>

        {/* Participants */}
        <div className="flex flex-col items-end shrink-0 min-w-[120px]">
          <Text variant="small" className="mb-1">{t("report.participants")}</Text>
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-bold text-[15px] leading-none">{row.participants}</span>
            {row.prevParticipants != null ? (
              <>
                <Delta curr={row.participants} prev={row.prevParticipants} />
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {partDiff !== 0 && partDiff != null ? `${partDiff > 0 ? "+" : ""}${partDiff}` : "="}
                  <span className="opacity-50 ml-1">(N-1: {row.prevParticipants})</span>
                </span>
              </>
            ) : (
              <span className="text-[10px] text-[var(--text-muted)] italic ml-1">{t("report.noLastYear")}</span>
            )}
          </div>
        </div>

        {/* Budget */}
        <div className="flex flex-col items-end shrink-0 min-w-[220px]">
          <Text variant="small" className="mb-1">{t("stats.estimated")} / {t("stats.realized")}</Text>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            {row.assignment.budget_override != null && (
              <span className="font-mono text-[12px] text-[var(--text-secondary)]">
                <Money>{fmtDA(row.assignment.budget_override, language)}</Money>
              </span>
            )}
            {currReal != null ? (
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-[12px]"><Money>{fmtDA(currReal, language)}</Money></span>
                {prevReal != null && (
                  <>
                    <Delta curr={currReal} prev={prevReal} />
                    <span className="text-[10px] text-[var(--text-muted)] font-mono opacity-70">
                      N-1: <Money>{fmtDA(prevReal, language)}</Money>
                    </span>
                  </>
                )}
                {budgDiff != null && budgDiff !== 0 && (
                  <span className={`text-[11px] font-mono font-bold ${budgDiff > 0 ? "text-[var(--danger)]" : "text-[var(--color-ok)]"}`}>
                    <Money>{budgDiff > 0 ? "+" : ""}{fmtDA(budgDiff, language)}</Money>
                  </span>
                )}
              </div>
            ) : (
              <Text variant="muted" className="italic text-[11px]">{t("labels.budgetNotEntered")}</Text>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ─── PDF generation ───────────────────────────────────────────────────────────

function buildPdf(
  report: DeptSection[],
  yearValue: number | undefined,
  language: string,
  t: (key: string) => string,
) {
  const isFr = language === "fr";
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const dateStr = new Date().toLocaleDateString(isFr ? "fr-FR" : "en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  // Header block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(180, 20, 40);
  doc.text("Air Algérie", 14, 18);
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(15);
  doc.text(t("report.pdfTitle"), 14, 27);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(
    `${t("report.pdfYear")}: ${yearValue ?? "—"}   ·   ${t("report.pdfGenerated")}: ${dateStr}`,
    14,
    34,
  );
  doc.setTextColor(0, 0, 0);

  // Thin red rule
  doc.setDrawColor(180, 20, 40);
  doc.setLineWidth(0.5);
  doc.line(14, 37, 283, 37);

  let curY = 43;

  for (const section of report) {
    if (curY > 175) { doc.addPage(); curY = 14; }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text(section.department.name.toUpperCase(), 14, curY);
    curY += 5;
    doc.setTextColor(0, 0, 0);

    const head = [[
      t("report.pdfTraining"),
      t("report.pdfCat"),
      t("report.pdfDuration"),
      t("report.pdfPartN"),
      t("report.pdfPartN1"),
      t("report.pdfDeltaPart"),
      t("report.pdfBudgetEst"),
      t("report.pdfRealN"),
      t("report.pdfRealN1"),
      t("report.pdfDeltaBudget"),
    ]];

    const body = section.rows.map((row) => {
      const partDiff =
        row.prevParticipants != null ? row.participants - row.prevParticipants : null;
      const realN = row.assignment.realized_budget;
      const realN1 = row.prevAssignment?.realized_budget;
      const budgDiff = realN != null && row.assignment.budget_override != null
        ? realN - row.assignment.budget_override
        : null;

      return [
        row.trainingTitle,
        row.trainingCategory === "specific" ? t("report.pdfSp") : t("report.pdfCom"),
        `${row.assignment.duration_days}j`,
        String(row.participants),
        row.prevParticipants != null ? String(row.prevParticipants) : "—",
        partDiff != null
          ? `${partDiff > 0 ? "+" : ""}${partDiff}`
          : t("report.pdfNew"),
        row.assignment.budget_override != null
          ? `${row.assignment.budget_override.toLocaleString()} DA`
          : "—",
        realN != null ? `${realN.toLocaleString()} DA` : "—",
        realN1 != null ? `${realN1.toLocaleString()} DA` : "—",
        budgDiff != null
          ? `${budgDiff > 0 ? "+" : ""}${budgDiff.toLocaleString()} DA`
          : "—",
      ];
    });

    autoTable(doc, {
      startY: curY,
      head,
      body,
      theme: "striped",
      headStyles: { fillColor: [180, 20, 40], textColor: 255, fontSize: 8, fontStyle: "bold" },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 55 },
        5: { fontStyle: "bold" },
        9: { fontStyle: "bold" },
      },
      margin: { left: 14, right: 14 },
      didParseCell: (data) => {
        if (data.section !== "body") return;
        if (data.column.index === 5 || data.column.index === 9) {
          const raw = String(data.cell.raw ?? "");
          if (raw.startsWith("+")) data.cell.styles.textColor = [180, 20, 40];
          else if (raw.startsWith("-")) data.cell.styles.textColor = [0, 140, 80];
        }
      },
    });

    curY = (doc as any).lastAutoTable.finalY + 12;
  }

  // Summary page
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(180, 20, 40);
  doc.text(t("report.pdfSummary"), 14, 20);
  doc.setTextColor(0, 0, 0);

  const totalPart   = report.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + r.participants, 0), 0);
  const totalPartN1 = report.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.prevParticipants ?? 0), 0), 0);
  const totalEst    = report.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.assignment.budget_override ?? 0), 0), 0);
  const totalReal   = report.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.assignment.realized_budget ?? 0), 0), 0);
  const totalEstN1  = report.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.prevAssignment?.budget_override ?? 0), 0), 0);
  const totalRealN1 = report.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.prevAssignment?.realized_budget ?? 0), 0), 0);
  const formN       = report.reduce((s, d) => s + d.rows.length, 0);
  const formN1      = report.reduce((s, d) => s + d.rows.filter((r) => r.prevAssignment != null).length, 0);
  const partDiff    = totalPart - totalPartN1;
  const formDiff    = formN - formN1;
  const estDiff     = totalEst - totalEstN1;
  const realDiff    = totalReal - totalRealN1;

  autoTable(doc, {
    startY: 26,
    head: [[t("report.pdfMetric"), "N", "N-1", "Var."]],
    body: [
      [
        t("report.pdfTrainings"),
        String(formN),
        String(formN1),
        `${formDiff >= 0 ? "+" : ""}${formDiff}`,
      ],
      [
        t("report.pdfParticipants"),
        String(totalPart),
        String(totalPartN1),
        `${partDiff >= 0 ? "+" : ""}${partDiff}`,
      ],
      [
        t("report.pdfEstBudget"),
        `${totalEst.toLocaleString()} DA`,
        totalEstN1 > 0 ? `${totalEstN1.toLocaleString()} DA` : "—",
        totalEstN1 > 0 ? `${estDiff >= 0 ? "+" : ""}${estDiff.toLocaleString()} DA` : "—",
      ],
      [
        t("report.pdfRealBudget"),
        `${totalReal.toLocaleString()} DA`,
        totalRealN1 > 0 ? `${totalRealN1.toLocaleString()} DA` : "—",
        totalRealN1 > 0 ? `${realDiff >= 0 ? "+" : ""}${realDiff.toLocaleString()} DA` : "—",
      ],
    ],
    theme: "striped",
    headStyles: { fillColor: [180, 20, 40], textColor: 255, fontSize: 10, fontStyle: "bold" },
    bodyStyles: { fontSize: 10 },
    columnStyles: { 3: { fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if (data.section !== "body" || data.column.index !== 3) return;
      const raw = String(data.cell.raw ?? "");
      if (raw.startsWith("+")) data.cell.styles.textColor = [180, 20, 40];
      else if (raw.startsWith("-")) data.cell.styles.textColor = [0, 140, 80];
    },
  });

  doc.save(`rapport-${yearValue ?? "export"}.pdf`);
}

// ─── Main page ────────────────────────────────────────────────────────────────

const ReportsPage: React.FC = () => {
  const { t, language } = useTranslation("reports");
  const toast = useToast();

  const [phase, setPhase] = useState<"configure" | "report">("configure");
  const [selectedYearId, setSelectedYearId] = useState<number | null>(null);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [report, setReport] = useState<DeptSection[] | null>(null);

  const { data: years = [] } = useQuery({ queryKey: ["years"], queryFn: api.years.list });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: api.departments.list });
  const { data: trainings = [] } = useQuery({ queryKey: ["trainings"], queryFn: api.trainings.list });
  const { data: assignments = [], isLoading } = useQuery({ queryKey: ["trainingAssignments"], queryFn: api.trainingAssignments.list });
  const { data: histories = [] } = useQuery({ queryKey: ["trainingHistories"], queryFn: api.trainingHistories.list });

  const activeYearId = useMemo(() => {
    if (selectedYearId != null) return selectedYearId;
    const cur = new Date().getFullYear();
    return (years.find((y) => y.value === cur) ?? years[0])?.id ?? null;
  }, [selectedYearId, years]);

  const activeYear = useMemo(() => years.find((y) => y.id === activeYearId), [years, activeYearId]);
  const prevYear   = useMemo(() => years.find((y) => y.value === (activeYear?.value ?? 0) - 1), [years, activeYear]);

  const trainingMap = useMemo(() => new Map(trainings.map((tr) => [tr.id!, tr])), [trainings]);
  const deptMap     = useMemo(() => new Map(departments.map((d) => [d.id!, d])), [departments]);

  // participant count per assignment_id
  const participantMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const h of histories) {
      map.set(h.assignment_id, (map.get(h.assignment_id) ?? 0) + 1);
    }
    return map;
  }, [histories]);

  // Current-year completed assignments
  const currentAssignments = useMemo(() =>
    assignments.filter((a) => {
      if (a.status !== "completed") return false;
      if (activeYearId != null && a.year_id !== activeYearId) return false;
      if (category !== "all") {
        const tr = trainingMap.get(a.training_id);
        if (!tr || tr.category !== (category === "specific" ? "specific" : "common")) return false;
      }
      return true;
    }),
  [assignments, activeYearId, category, trainingMap]);

  const filteredAssignments = useMemo(() => {
    const q = normalize(search);
    if (!q) return currentAssignments;
    return currentAssignments.filter((a) => {
      const tr = trainingMap.get(a.training_id);
      const d  = deptMap.get(a.department_id);
      return (tr ? normalize(tr.title).includes(q) : false) || (d ? normalize(d.name).includes(q) : false);
    });
  }, [currentAssignments, search, trainingMap, deptMap]);

  // Group by department for the selection list
  const byDept = useMemo(() => {
    const map = new Map<number, TrainingAssignment[]>();
    for (const a of filteredAssignments) {
      if (!map.has(a.department_id)) map.set(a.department_id, []);
      map.get(a.department_id)!.push(a);
    }
    return map;
  }, [filteredAssignments]);

  // N-1 assignments for comparison
  const prevAssignments = useMemo(() =>
    prevYear ? assignments.filter((a) => a.year_id === prevYear.id) : [],
  [assignments, prevYear]);

  // Check-all state against current filter
  const allFilteredIds = useMemo(() => filteredAssignments.map((a) => a.id!), [filteredAssignments]);
  const allChecked = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.has(id));

  function toggleAssignment(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allChecked) allFilteredIds.forEach((id) => next.delete(id));
      else allFilteredIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function toggleDept(deptId: number) {
    const deptIds = (byDept.get(deptId) ?? []).map((a) => a.id!);
    const allCheckedDept = deptIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allCheckedDept) deptIds.forEach((id) => next.delete(id));
      else deptIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function generateReport() {
    const selected = currentAssignments.filter((a) => selectedIds.has(a.id!));

    // Build N-1 lookup: "training_id:department_id" → assignment
    const prevLookup = new Map<string, TrainingAssignment>();
    for (const a of prevAssignments) {
      prevLookup.set(`${a.training_id}:${a.department_id}`, a);
    }

    // Build dept sections
    const sectionMap = new Map<number, ReportRow[]>();
    for (const a of selected) {
      const tr   = trainingMap.get(a.training_id);
      const dept = deptMap.get(a.department_id);
      if (!tr || !dept) continue;
      const prevA = prevLookup.get(`${a.training_id}:${a.department_id}`);
      const row: ReportRow = {
        assignment: a,
        trainingTitle: tr.title,
        trainingCategory: tr.category,
        trainingInternal: tr.is_internal,
        department: dept,
        participants: participantMap.get(a.id!) ?? 0,
        prevAssignment: prevA,
        prevParticipants: prevA ? (participantMap.get(prevA.id!) ?? 0) : undefined,
      };
      if (!sectionMap.has(a.department_id)) sectionMap.set(a.department_id, []);
      sectionMap.get(a.department_id)!.push(row);
    }

    const sections: DeptSection[] = departments
      .filter((d) => sectionMap.has(d.id!))
      .map((d) => ({ department: d, rows: sectionMap.get(d.id!)! }));

    setReport(sections);
    setPhase("report");
  }

  // ─── Configure phase ────────────────────────────────────────────────────────

  if (phase === "configure") {
    const selectedCount = currentAssignments.filter((a) => selectedIds.has(a.id!)).length;
    const selectedDepts = new Set(
      currentAssignments.filter((a) => selectedIds.has(a.id!)).map((a) => a.department_id),
    ).size;

    return (
      <PageWrapper locked={true}>
        <Stack gap={40} className="flex-1 overflow-hidden">
          <header className="flex-none">
            <Heading level={1}>
              {t("title")} <span className="text-[var(--accent-crimson)]">{t("subtitle")}</span>
            </Heading>
          </header>

          <div className="flex flex-col lg:flex-row gap-8 flex-1 overflow-hidden">

            {/* ── Primary: assignment selector ─────────────────────────── */}
            <div className="w-full lg:flex-[14] h-full overflow-y-auto pr-4 custom-scrollbar">
              <Stack gap={16}>

                {/* Filter bar */}
                <Card variant="normal">
                  <Card.Content>
                    <div className="flex flex-wrap items-end gap-4">
                      <FormGroup label={t("generate.yearLabel")}>
                        <SearchableSelect
                          value={activeYearId ?? ""}
                          onChange={(val) => setSelectedYearId(Number(val))}
                          options={years.map((y) => ({ value: y.id!, label: String(y.value) }))}
                        />
                      </FormGroup>

                      <FormGroup label={t("labels.type")}>
                        <div className="flex gap-2 h-[var(--h-unit)] items-center">
                          {(["all", "specific", "common"] as CategoryFilter[]).map((c) => (
                            <button
                              key={c}
                              onClick={() => setCategory(c)}
                              className={`px-3 py-1.5 rounded-[var(--radius-button)] text-[11px] font-bold uppercase tracking-widest border transition-all duration-200 ${
                                category === c
                                  ? "bg-[var(--bg-elevated)] border-[var(--accent-crimson)] text-[var(--accent-crimson)]"
                                  : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text-muted)]"
                              }`}
                            >
                              {t(`categories.${c}`)}
                            </button>
                          ))}
                        </div>
                      </FormGroup>

                      <div className="flex-1 min-w-[220px]">
                        <FormGroup label={t("generate.searchLabel")}>
                          <div className="relative">
                            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                            <Input
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                              placeholder={t("generate.searchLabel")}
                              className="pl-8"
                            />
                          </div>
                        </FormGroup>
                      </div>
                    </div>
                  </Card.Content>
                </Card>

                {/* Selection toolbar */}
                <div className="flex items-center justify-between px-1">
                  <Text variant="muted" className="text-[11px] font-mono">
                    {selectedCount} {t("generate.selected")} / {filteredAssignments.length}
                  </Text>
                  <Button variant="secondary" size="sm" onClick={toggleAll} disabled={filteredAssignments.length === 0}>
                    {allChecked ? t("generate.clearAll") : t("generate.selectAll")}
                  </Button>
                </div>

                {/* Assignment list */}
                {isLoading ? (
                  <div className="py-16 border border-[var(--border)] bg-[var(--bg-elevated)] rounded-[var(--radius-main)] flex items-center justify-center gap-3">
                    <Loader2 size={20} className="animate-spin text-[var(--accent-crimson)]" />
                    <Text variant="muted">{t("labels.loadingData")}</Text>
                  </div>
                ) : filteredAssignments.length === 0 ? (
                  <div className="py-16 text-center border border-[var(--border)] bg-[var(--bg-elevated)] rounded-[var(--radius-main)] flex flex-col items-center justify-center gap-3">
                    <Search size={32} className="text-[var(--text-muted)] opacity-25" />
                    <Text variant="muted" className="italic">{t("generate.noAssignments")}</Text>
                  </div>
                ) : (
                  <Stack gap={20}>
                    {departments.filter((d) => byDept.has(d.id!)).map((dept) => {
                      const deptList = byDept.get(dept.id!)!;
                      const allDeptChecked = deptList.every((a) => selectedIds.has(a.id!));

                      return (
                        <Stack key={dept.id} gap={6}>
                          {/* Dept header */}
                          <div className="flex items-center gap-3 px-1">
                            <Building2 size={12} className="text-[var(--text-muted)]" />
                            <Text variant="small" weight={700} className="opacity-50 tracking-[0.12em] uppercase">
                              {dept.name}
                            </Text>
                            <Badge variant="default" className="w-fit px-2 h-5 text-[10px]">
                              {deptList.length}
                            </Badge>
                            <button
                              onClick={() => toggleDept(dept.id!)}
                              className="ml-auto text-[10px] font-bold text-[var(--text-muted)] hover:text-[var(--accent-crimson)] transition-colors cursor-pointer"
                            >
                              {allDeptChecked ? t("generate.clearAll") : t("generate.selectAll")}
                            </button>
                          </div>

                          {/* Assignment chips */}
                          {deptList.map((a) => {
                            const tr      = trainingMap.get(a.training_id);
                            const checked = selectedIds.has(a.id!);
                            if (!tr) return null;

                            return (
                              <button
                                key={a.id}
                                onClick={() => toggleAssignment(a.id!)}
                                className={`flex items-center gap-4 p-4 rounded-[var(--radius-main)] border text-left w-full transition-all duration-150 ${
                                  checked
                                    ? "bg-[var(--accent-crimson)]/5 border-[var(--accent-crimson)]/30"
                                    : "bg-[var(--bg-elevated)] border-[var(--border)] hover:bg-[var(--bg-hover)]"
                                }`}
                              >
                                {/* Checkbox */}
                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all duration-150 ${
                                  checked
                                    ? "bg-[var(--accent-crimson)] border-[var(--accent-crimson)]"
                                    : "border-[var(--border)] bg-transparent"
                                }`}>
                                  {checked && <Check size={12} className="text-white" strokeWidth={3} />}
                                </div>

                                {/* Icon */}
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                  tr.category === "specific"
                                    ? "bg-[var(--primary-soft)] text-[var(--accent-crimson)]"
                                    : "bg-[var(--color-ok-soft)] text-[var(--color-ok)]"
                                }`}>
                                  <GraduationCap size={16} />
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                  <Text weight={600} className="truncate leading-tight">{tr.title}</Text>
                                  <Text variant="muted" className="text-[10px]">
                                    {a.duration_days}j · {tr.is_internal ? t("labels.internal") : t("labels.external")}
                                  </Text>
                                </div>

                                {/* Category badge */}
                                <Badge
                                  variant={tr.category === "specific" ? "destructive" : "default"}
                                  className="text-[9px] px-1.5 shrink-0"
                                >
                                  {t(`categories.${tr.category}`)}
                                </Badge>
                              </button>
                            );
                          })}
                        </Stack>
                      );
                    })}
                  </Stack>
                )}
              </Stack>
            </div>

            {/* ── Secondary: summary + generate ────────────────────────── */}
            <div className="w-full lg:flex-[5] h-full overflow-y-auto pr-2 custom-scrollbar">
              <Stack gap={16}>
                <Card variant="normal">
                  <div className="p-5 border-b border-[var(--border)]">
                    <Heading level={3}>{t("generate.summaryTitle")}</Heading>
                  </div>
                  <div className="p-5">
                    <Stack gap={14}>
                      <MetaRow label={t("generate.yearLabel")}>
                        <Text weight={700} className="font-mono">{activeYear?.value ?? "—"}</Text>
                      </MetaRow>
                      <MetaRow label={t("generate.prevYearLabel")}>
                        <Text weight={700} className="font-mono text-[var(--text-muted)]">
                          {prevYear?.value ?? t("generate.noPrevYear")}
                        </Text>
                      </MetaRow>
                      <div className="h-px bg-[var(--border)]" />
                      <MetaRow label={t("generate.selectedCount")}>
                        <span className="font-mono font-bold text-2xl text-[var(--accent-crimson)]">
                          {selectedCount}
                        </span>
                      </MetaRow>
                      <MetaRow label={t("generate.deptCount")}>
                        <Text weight={700} className="font-mono">{selectedDepts}</Text>
                      </MetaRow>
                    </Stack>
                  </div>
                </Card>

                <Button
                  variant="primary"
                  className="w-full"
                  disabled={selectedCount === 0}
                  onClick={generateReport}
                  leftIcon={<BarChart2 size={15} />}
                >
                  {t("generate.generateBtn")} ({selectedCount})
                </Button>

                {prevYear == null && years.length > 0 && (
                  <div className="px-4 py-3 rounded-[var(--radius-main)] bg-[var(--color-warn-soft)] border border-[var(--color-warn)]/30">
                    <Text variant="small" className="text-[var(--color-warn)] leading-snug">
                      {t("generate.noPrevYearWarn")}
                    </Text>
                  </div>
                )}
              </Stack>
            </div>

          </div>
        </Stack>
      </PageWrapper>
    );
  }

  // ─── Report phase ───────────────────────────────────────────────────────────

  const totalAssignments = report!.reduce((s, d) => s + d.rows.length, 0);
  const totalPart        = report!.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + r.participants, 0), 0);
  const totalEst         = report!.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.assignment.budget_override ?? 0), 0), 0);
  const totalReal        = report!.reduce((s, d) => s + d.rows.reduce((ss, r) => ss + (r.assignment.realized_budget ?? 0), 0), 0);

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">

        {/* Header */}
        <header className="flex-none">
          <div className="mb-3">
            <button
              onClick={() => setPhase("configure")}
              className="flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors text-[12px] font-bold cursor-pointer"
            >
              <ChevronLeft size={14} /> {t("report.backLabel")}
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <Heading level={1}>
              {t("report.title")} <span className="text-[var(--accent-crimson)]">{activeYear?.value}</span>
            </Heading>
            <Button
              variant="primary"
              leftIcon={<Download size={14} />}
              onClick={() => {
                buildPdf(report!, activeYear?.value, language, t);
                toast.success(t("report.pdfDownloaded"), {
                  description: t("report.pdfDownloadedDesc").replace("{year}", String(activeYear?.value ?? "export")),
                  kicker: "DOWNLOAD",
                });
              }}
            >
              {t("report.downloadPdf")}
            </Button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          <Stack gap={24}>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatTile
                label={t("report.totalAssignments")}
                value={String(totalAssignments)}
                accent="var(--accent-crimson)"
              />
              <StatTile label={t("report.totalParticipants")} value={String(totalPart)} />
              <StatTile
                label={t("stats.totalEstimatedBudget")}
                value={totalEst > 0 ? <Money>{fmtDA(totalEst, language)}</Money> : "—"}
              />
              <StatTile
                label={t("stats.totalRealizedBudget")}
                value={totalReal > 0 ? <Money>{fmtDA(totalReal, language)}</Money> : "—"}
                accent="var(--color-ok)"
              />
            </div>

            {/* Department sections */}
            {report!.map((section) => {
              const deptPart   = section.rows.reduce((s, r) => s + r.participants, 0);
              const deptPartN1 = section.rows.reduce((s, r) => s + (r.prevParticipants ?? 0), 0);
              const deptReal   = section.rows.reduce((s, r) => s + (r.assignment.realized_budget ?? 0), 0);

              return (
                <Stack key={section.department.id} gap={12}>
                  {/* Dept header */}
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                      <Building2 size={14} className="text-[var(--text-muted)]" />
                      <Heading level={4} className="uppercase tracking-widest text-[11px] text-[var(--text-secondary)]">
                        {section.department.name}
                      </Heading>
                      <Badge variant="default" className="w-fit px-2 h-5 text-[10px]">
                        {section.rows.length}
                      </Badge>
                    </div>
                    <div className="flex gap-6">
                      <div className="flex gap-2 items-baseline">
                        <Text variant="small">{t("report.deptParticipants")}</Text>
                        <Text weight={700} className="font-mono">{deptPart}</Text>
                        {deptPartN1 > 0 && (
                          <>
                            <Delta curr={deptPart} prev={deptPartN1} />
                            <Text variant="muted" className="text-[10px] font-mono">
                              {t("report.vsLastYear")}: {deptPartN1}
                            </Text>
                          </>
                        )}
                      </div>
                      {deptReal > 0 && (
                        <div className="flex gap-2 items-baseline">
                          <Text variant="small">{t("stats.realized")}</Text>
                          <Text weight={700} className="font-mono text-[var(--accent-crimson)]">
                            <Money>{fmtDA(deptReal, language)}</Money>
                          </Text>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Training rows */}
                  <div className="flex flex-col gap-3 pl-6 border-l border-[var(--border)]">
                    {section.rows.map((row) => (
                      <ReportRowComp key={row.assignment.id} row={row} />
                    ))}
                  </div>
                </Stack>
              );
            })}

          </Stack>
        </div>
      </Stack>
    </PageWrapper>
  );
};

export default ReportsPage;

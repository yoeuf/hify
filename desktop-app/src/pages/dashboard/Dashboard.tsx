import React, { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, CalendarPlus, LayoutDashboard, Calendar } from "lucide-react";
import { api } from "../../lib/api";
import { useToast } from "../../components/ui/toast-tsx";
import type { Year } from "@hify/shared";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { TrainingSection } from "./sections/TrainingSection";
import { RecurringSection } from "./sections/RecurringSection";
import { SessionsSection } from "./sections/SessionsSection";
import { PeopleSection } from "./sections/PeopleSection";
import { QuickAccessSection } from "./sections/QuickAccessSection";
import { TrainingRecapSection, DeptPerformanceSection, BudgetRecapSection } from "./sections/PastYearSections";
import { useTranslation } from "l_i18n";

const CURRENT_YEAR = new Date().getFullYear();

export default function Dashboard() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();

  const { data: yearList = [] } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });
  const years = [...yearList].sort((a, b) => a.value - b.value);
  const defaultYear = years.find((y) => y.value === CURRENT_YEAR) ?? years[years.length - 1] ?? null;
  const [selectedYear, setSelectedYear] = useState<Year | null>(null);
  const resolvedYear = selectedYear ?? defaultYear;

  // Track whether the year strip is scrolled to its edges. When an edge is
  // reached there is no further year in that direction, so the matching arrow
  // turns into a "create year" button.
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  const updateEdges = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 1);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  };

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [years.length]);

  const scroll = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 160, behavior: "smooth" });
  };

  // Confirmation flow for creating a brand-new fiscal year (min-1 or max+1).
  const [pendingYear, setPendingYear] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  const newerYear = years.length ? years[years.length - 1].value + 1 : CURRENT_YEAR;
  const olderYear = years.length ? years[0].value - 1 : CURRENT_YEAR;

  const confirmCreateYear = async () => {
    if (pendingYear == null) return;
    setCreating(true);
    try {
      const created = await api.years.create({ value: pendingYear });
      await qc.invalidateQueries({ queryKey: ["years"] });
      setSelectedYear(created);
      toast.success(t("dashboard.createYearSuccess", { year: String(pendingYear) }));
      setPendingYear(null);
    } catch (err) {
      toast.error(t("dashboard.createYearError"), {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setCreating(false);
    }
  };

  const isCurrentYear = resolvedYear?.value === CURRENT_YEAR;

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* === Pinned Header (Consistently Clean) === */}
        <header className="flex-none pt-2 flex items-end justify-between">
          <div className="flex items-end gap-6">
            <Heading level={1}>
              {t("dashboard.titleMain")} <span className="text-[var(--accent-crimson)]">{t("dashboard.titleAccent")}</span>
            </Heading>

            {resolvedYear && isCurrentYear && (
              <div className="mb-4 flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--primary-soft)] border border-[var(--primary-soft)]">
                <span className="text-[var(--accent-crimson)] text-[10px] font-extrabold uppercase tracking-[0.15em]">
                  {t("dashboard.activeYear")}
                </span>
              </div>
            )}
          </div>

          {/* Precision Year Navigator */}
          {years.length > 0 && (
            <div className="flex items-center gap-3 mb-1">
              <NavArrow
                dir="left"
                mode={atStart ? "create" : "scroll"}
                title={atStart ? t("dashboard.createYearAction", { year: String(olderYear) }) : undefined}
                onClick={atStart ? () => setPendingYear(olderYear) : () => scroll(-1)}
              />

              <div
                ref={scrollRef}
                onScroll={updateEdges}
                className="flex items-center gap-2 overflow-hidden max-w-[320px] scroll-smooth no-scrollbar"
              >
                {years.map((y) => {
                  const active = resolvedYear?.id === y.id;
                  return (
                    <button
                      key={y.id}
                      onClick={() => setSelectedYear(y)}
                      className={`
                        flex-shrink-0 min-w-[60px] h-9 rounded-full font-bold text-[13px] transition-all duration-200
                        ${active 
                          ? "bg-[var(--accent-crimson)] text-white shadow-[0_4px_12px_rgba(228,36,28,0.25)]" 
                          : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[rgba(0,0,0,0.03)]"}
                      `}
                    >
                      {y.value}
                    </button>
                  );
                })}
              </div>

              <NavArrow
                dir="right"
                mode={atEnd ? "create" : "scroll"}
                title={atEnd ? t("dashboard.createYearAction", { year: String(newerYear) }) : undefined}
                onClick={atEnd ? () => setPendingYear(newerYear) : () => scroll(1)}
              />
            </div>
          )}
        </header>

        {/* === Scrollable Content Area === */}
        <div className="flex-1 overflow-y-auto pr-6 custom-scrollbar">
          {!resolvedYear ? (
            <Stack gap={48}>
              <QuickAccessSection />
              <div className="py-16 text-center">
                <Stack gap={16}>
                  <Heading level={2}>{t("dashboard.noFiscalYear")}</Heading>
                  <Text variant="muted">{t("dashboard.importHint")}</Text>
                </Stack>
              </div>
            </Stack>
          ) : (
            <Stack gap={48}>
              <QuickAccessSection />
              {/* Subtle Section Divider Info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[rgba(0,0,0,0.02)] flex items-center justify-center text-[var(--text-muted)]">
                    <LayoutDashboard size={14} />
                  </div>
                  <Text weight={700} size="sm">
                    {t("dashboard.boardOf")} <span className="text-[var(--accent-crimson)] font-extrabold">{resolvedYear.value}</span>
                  </Text>
                </div>
                <Text variant="muted" size="xs" weight={600} className="uppercase tracking-widest">
                  {t("dashboard.lastUpdated")}: {new Date().toLocaleDateString()}
                </Text>
              </div>

              {isCurrentYear ? (
                <>
                  <TrainingSection yearId={resolvedYear.id!} />
                  <RecurringSection />
                  <SessionsSection />
                  <PeopleSection yearValue={resolvedYear.value} />
                </>
              ) : (
                <>
                  <TrainingRecapSection yearId={resolvedYear.id!} />
                  <DeptPerformanceSection yearId={resolvedYear.id!} />
                  <BudgetRecapSection yearId={resolvedYear.id!} />
                  <PeopleSection yearValue={resolvedYear.value} hideWebUsers />
                </>
              )}
            </Stack>
          )}
        </div>
      </Stack>

      <CreateYearDialog
        open={pendingYear != null}
        year={pendingYear}
        loading={creating}
        onClose={() => { if (!creating) setPendingYear(null); }}
        onConfirm={confirmCreateYear}
      />
    </PageWrapper>
  );
}

function NavArrow({
  dir,
  mode = "scroll",
  title,
  onClick,
}: {
  dir: "left" | "right";
  mode?: "scroll" | "create";
  title?: string;
  onClick: () => void;
}) {
  const isCreate = mode === "create";
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 border ${
        isCreate
          ? "text-[var(--accent-crimson)] border-[var(--primary-soft)] bg-[var(--primary-soft)] hover:brightness-95"
          : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[rgba(0,0,0,0.05)] border-[rgba(0,0,0,0.05)]"
      }`}
    >
      {isCreate ? <Plus size={14} /> : dir === "left" ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
    </button>
  );
}

function CreateYearDialog({
  open,
  year,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean;
  year: number | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Enter") onConfirm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, onConfirm]);

  return (
    <AnimatePresence>
      {open && year != null && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[rgba(16,14,12,0.4)] backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="relative w-full max-w-[420px] bg-white rounded-[20px] border border-[rgba(0,0,0,0.08)] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col"
          >
            <div className="px-8 pt-8 pb-6 flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[var(--primary-soft)] text-[var(--accent-crimson)] flex items-center justify-center">
                <CalendarPlus size={26} />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[var(--accent-crimson)] text-[10px] font-extrabold uppercase tracking-[0.15em]">
                  {t("dashboard.createYearBadge")}
                </span>
                <Heading level={2}>{t("dashboard.createYearTitle")}</Heading>
              </div>
              <Text variant="muted">{t("dashboard.createYearConfirm", { year: String(year) })}</Text>
            </div>

            <div className="px-8 pb-8 pt-6 bg-[rgba(26,21,18,0.02)] border-t border-[rgba(0,0,0,0.04)] flex items-center justify-center gap-3">
              <button
                onClick={onClose}
                disabled={loading}
                className="flex-1 h-12 rounded-xl font-bold text-[13px] text-[var(--text-muted)] border border-[rgba(0,0,0,0.08)] hover:bg-[rgba(0,0,0,0.03)] transition-all disabled:opacity-50"
              >
                {t("dashboard.createYearCancel")}
              </button>
              <button
                onClick={onConfirm}
                disabled={loading}
                className="flex-[1.2] h-12 rounded-xl font-bold text-[13px] text-white bg-[var(--accent-crimson)] shadow-[0_4px_12px_rgba(228,36,28,0.25)] hover:brightness-110 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Plus size={15} />
                {t("dashboard.createYearAction", { year: String(year) })}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

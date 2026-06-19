import React, { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LayoutDashboard, Calendar } from "lucide-react";
import { api } from "../../lib/api";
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

  const { data: yearList = [] } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });
  const years = [...yearList].sort((a, b) => a.value - b.value);
  const defaultYear = years.find((y) => y.value === CURRENT_YEAR) ?? years[years.length - 1] ?? null;
  const [selectedYear, setSelectedYear] = useState<Year | null>(null);
  const resolvedYear = selectedYear ?? defaultYear;

  const scroll = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 160, behavior: "smooth" });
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
              <NavArrow dir="left" onClick={() => scroll(-1)} />
              
              <div ref={scrollRef} className="flex items-center gap-2 overflow-hidden max-w-[320px] scroll-smooth no-scrollbar">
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

              <NavArrow dir="right" onClick={() => scroll(1)} />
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
    </PageWrapper>
  );
}

function NavArrow({ dir, onClick }: { dir: "left" | "right"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[rgba(0,0,0,0.05)] border border-[rgba(0,0,0,0.05)]"
    >
      {dir === "left" ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
    </button>
  );
}

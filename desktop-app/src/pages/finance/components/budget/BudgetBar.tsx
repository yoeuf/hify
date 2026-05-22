import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  GraduationCap, Search, Loader2, X, Globe,
  Building2, Check, Trash2, MapPin, Plus,
  ChevronDown, LayoutGrid, List, ChevronRight,
} from "lucide-react";
import { api } from "../../../../lib/api";
import { T, serif, sans, mono } from "../../../../lib/tokens";
import type {
  Training, TrainingAssignment, TrainingHistory,
  Employee, Department, Year, AssignmentStatus, Grade,
} from "@hify/shared";

import { PageWrapper } from "../../../../components/layout/PageWrapper";
import { Stack } from "../../../../components/layout/Stack";
import { Heading, Text } from "../../../../components/ui/Typography";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { Badge } from "../../../../components/ui/Badge";
import { Select } from "../../../../components/ui/Select";

import { Card } from "../../../../components/ui/card";
import { Row } from "../../../../components/ui/row";

import DeleteConfirmDialog from "../../../../components/ui/DeleteConfirmDialog";
import PlusRotateButton from "../../../../components/ui/PlusRotateButton";
import TrashShakeButton from "../../../../components/ui/TrashShakeButton";

import { fmt } from "./budgetUtils";
import type { BarSegment } from "./budgetUtils";
import { useTranslation } from "l_i18n";
import { Money } from "../../../../components/ui/Money";
// ─── BudgetBar ────────────────────────────────────────────────────────────────

export const BudgetBar: React.FC<{ segments: BarSegment[]; totalBudget: number; totalAssigned: number; totalQuota: number }> = ({ segments, totalBudget, totalAssigned, totalQuota }) => {
  const { t } = useTranslation("finance");
  const [hovered, setHovered] = useState(false);
  // Always put the active segment first so its fill visually starts from the bar's left edge.
  const displaySegments = useMemo(
    () => [...segments].sort((a, b) => Number(b.active) - Number(a.active)),
    [segments]
  );
  return (
    <div className="mb-12 relative" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-[var(--accent-crimson)] shadow-[0_0_10px_rgba(228,36,28,0.4)]" />
          <Text variant="small" weight={700} className="tracking-[0.15em] text-[var(--text-main)] uppercase">{t("labels.budgetDistribution")}</Text>
        </div>
        <div className="flex gap-6">
          {totalBudget > 0 && (
            <span className="font-mono text-[13px] text-[var(--text-muted)]">
              <Money><span className="font-extrabold text-[var(--text-main)]">{fmt(totalBudget)}</span> {t("labels.da")}</Money>
            </span>
          )}
          <span className="font-mono text-[13px] text-[var(--text-muted)]">
            <span className="font-extrabold text-[var(--text-main)]">{totalAssigned}</span>/{totalQuota} {t("labels.assigned_plural")}
          </span>
        </div>
      </div>

      <div className="h-8 rounded-full flex gap-1 p-1 bg-[rgba(0,0,0,0.04)] border border-[rgba(0,0,0,0.05)] shadow-inner relative overflow-hidden">
        {displaySegments.map(s => (
          <div key={s.key} className="relative overflow-hidden bg-[rgba(255,255,255,0.2)] rounded-lg transition-all duration-700 ease-out" style={{ flex: s.fraction }}>
            {s.active && (
              <div
                className="absolute inset-y-0 left-0 rounded-md transition-all duration-1000 ease-out"
                style={{
                  width: `${s.fill * 100}%`,
                  background: s.gradient,
                  boxShadow: `0 0 12px ${s.glowColor}`,
                }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-3 px-1">
        {displaySegments.map(s => (
          <div key={s.key} className={`flex items-center gap-2 transition-opacity duration-300 ${s.active ? "opacity-100" : "opacity-60"}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dotColor }} />
            <Text variant="muted" weight={700} className="uppercase tracking-widest">{s.label}</Text>
          </div>
        ))}
      </div>

      {hovered && displaySegments.length > 1 && (
        <div className="absolute -top-2.5 right-6 bg-[rgba(255,255,255,0.95)] backdrop-blur-xl border border-[var(--border)] rounded-2xl p-4 shadow-xl flex flex-col gap-2 z-20 animate-in fade-in slide-in-from-top-1 overflow-hidden">
          {displaySegments.map(s => (
            <div key={s.key} className="flex items-center gap-4">
              <div className="w-8 h-2 rounded-full" style={{ background: s.gradient }} />
              <Text weight={700} className={s.active ? "text-[var(--text-main)]" : "text-[var(--text-muted)]"}>{s.label}</Text>
              <Text weight={700} className={`ml-auto pl-5 ${s.active ? "" : "text-[var(--text-muted)]"}`} style={{ color: s.active ? s.dotColor : undefined }}>
                {(s.fill * 100).toFixed(0)}%
              </Text>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


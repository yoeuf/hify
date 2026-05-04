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

import { fmt, STATUS_CFG, parseQuota, qTotal, CAT_CFG } from "./budgetUtils";
import type { Instance } from "./budgetUtils";
import { useTranslation } from "l_i18n";
// ─── Instance Components (Cinematic) ─────────────────────────────────────────

export const InstCard: React.FC<{ instance: Instance; onClick: () => void }> = ({ instance: inst, onClick }) => {
  const { t: trans } = useTranslation("finance");
  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  
  return (
    <Card 
      width="100%" 
      height={260} 
      theme={cfg.theme} 
      config={{ lift: 6, glow: 0.8, iridescence: 0.2 }} 
      onClick={onClick}
    >
      <div className="flex flex-col h-full p-6 box-border">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
            <GraduationCap size={20} />
          </div>
          <div className="min-w-0">
            <Heading level={4} className="line-clamp-2 leading-tight mb-1">{t.title}</Heading>
            <Text variant="muted" weight={700} className="font-mono tracking-widest">{inst.year.value}</Text>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap mb-4">
          <Badge variant="outline" className="text-[9px] uppercase tracking-widest border-current opacity-60" style={{ color: cfg.color }}>{trans(`categories.${t.category as "common" | "specific"}`)}</Badge>
          <Badge variant="outline" className="text-[9px] uppercase tracking-widest border-current opacity-60" style={{ color: t.is_internal ? "var(--success)" : "var(--color-warn)" }}>{t.is_internal ? trans("categories.internal") : trans("categories.external")}</Badge>
        </div>

        <div className="mt-auto">
          <div className="flex items-center justify-between mb-2">
            <Text weight={700} variant="muted" className="font-mono">
              {inst.totalAssigned}<span className="opacity-30">/{inst.totalQuota}</span>
            </Text>
            <Text weight={700} className="font-mono">
              {inst.totalBudget > 0 ? `${fmt(inst.totalBudget)} ${trans("labels.da")}` : `${inst.assignments.length} ${inst.assignments.length > 1 ? trans("labels.depts_plural") : trans("labels.depts")}`}
            </Text>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
            <div className="h-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, backgroundColor: cfg.color }} />
          </div>
        </div>
      </div>
    </Card>
  );
};

export const InstRow: React.FC<{ instance: Instance; onClick: () => void }> = ({ instance: inst, onClick }) => {
  const { t: trans } = useTranslation("finance");
  const t = inst.training;
  const pct = inst.totalQuota > 0 ? Math.round((inst.totalAssigned / inst.totalQuota) * 100) : 0;
  const cfg = CAT_CFG[t.category as keyof typeof CAT_CFG] || CAT_CFG.common;
  
  return (
    <Row 
      height={100} 
      theme={cfg.theme} 
      onClick={onClick} 
      config={{ glow: 0.6, iridescence: 0.1, lift: 4 }}
    >
      <div className="flex items-center gap-8 h-full px-8">
        <div className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center shadow-sm" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
          <GraduationCap size={24} />
        </div>
        
        <div className="flex-[14] min-w-0">
          <Heading level={3} className="truncate mb-1.5">{t.title}</Heading>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-[9px] uppercase font-black tracking-widest px-2" style={{ color: cfg.color, borderColor: cfg.color + "44" }}>{trans(`categories.${t.category as "common" | "specific"}`)}</Badge>
            <Badge variant="outline" className="text-[9px] uppercase font-black tracking-widest px-2" style={{ color: t.is_internal ? "var(--success)" : "var(--color-warn)", borderColor: t.is_internal ? "rgba(16,185,129,0.27)" : "rgba(245,158,11,0.27)" }}>{t.is_internal ? trans("categories.internal") : trans("categories.external")}</Badge>
            {t.location && (
              <span className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-extrabold uppercase tracking-widest">
                <MapPin size={11} className="opacity-50" /> {t.location}
              </span>
            )}
          </div>
        </div>

        <div className="text-center shrink-0 flex-[2]">
          <Text weight={700} className="font-mono text-xl block leading-none mb-1">{inst.year.value}</Text>
          <Text variant="muted" weight={700} className="uppercase tracking-widest">{trans("stats.year")}</Text>
        </div>

        <div className="text-center shrink-0 flex-[2]">
          <Text weight={700} className="font-mono text-xl block leading-none mb-1">{inst.assignments.length}</Text>
          <Text variant="muted" weight={700} className="uppercase tracking-widest">{inst.assignments.length > 1 ? trans("labels.depts_plural") : trans("labels.depts")}</Text>
        </div>

        {inst.totalBudget > 0 && (
          <div className="shrink-0 flex-[4] text-right">
            <Text weight={700} className="font-mono text-base block leading-none mb-1 text-[var(--text-main)]">{fmt(inst.totalBudget)}</Text>
            <Text variant="muted" weight={700} className="uppercase tracking-widest">{trans("stats.budgetUtilization")} ({trans("labels.da")})</Text>
          </div>
        )}

        <div className="shrink-0 flex-[3] ml-4">
          <div className="flex justify-between items-end mb-2">
            <Text weight={700} className="font-mono text-sm leading-none">
              {inst.totalAssigned}<span className="text-[11px] opacity-30">/{inst.totalQuota}</span>
            </Text>
            <Text weight={700} className="font-mono" style={{ color: cfg.color }}>{pct}%</Text>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
            <div className="h-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(0,0,0,0.1)]" style={{ width: `${pct}%`, backgroundColor: cfg.color }} />
          </div>
        </div>

        <div className="flex-[1] flex justify-end">
          <ChevronRight size={18} className="text-[var(--text-muted)] opacity-30" />
        </div>
      </div>
    </Row>
  );
};


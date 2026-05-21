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

import { useTranslation } from "l_i18n";
import { fmt } from "./budgetUtils";
import type { Instance, BarSegment } from "./budgetUtils";
// ─── DeptMultiSelect ──────────────────────────────────────────────────────────

export const DeptMultiSelect: React.FC<{ departments: Department[]; value: number[]; onChange: (v: number[]) => void }> = ({ departments, value, onChange }) => {
  const { t } = useTranslation("finance");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button 
        onClick={() => setOpen(o => !o)} 
        className={`
          flex items-center gap-2 px-4 h-12 rounded-2xl border backdrop-blur-sm transition-all duration-200 overflow-hidden
          ${value.length > 0 ? "border-[rgba(228,36,28,0.2)] bg-[rgba(228,36,28,0.04)] text-[var(--accent-crimson)]" : "border-[var(--border)] bg-white/60 text-[var(--text-muted)]"}
        `}
      >
        <Building2 size={14} />
        <Text variant="small" weight={700} className="text-current uppercase tracking-wider">
          {value.length === 0 ? t("labels.directions_plural") : `${value.length} ${value.length > 1 ? t("labels.directions_plural") : t("labels.directions")}`}
        </Text>
        <ChevronDown size={12} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-[100] bg-white border border-[var(--border)] rounded-2xl p-2 min-w-[260px] max-h-72 overflow-y-auto shadow-2xl animate-in fade-in slide-in-from-top-2">
          {value.length > 0 && (
            <button 
              onClick={() => onChange([])} 
              className="w-full p-2.5 mb-1 rounded-xl bg-[rgba(228,36,28,0.06)] text-[var(--accent-crimson)] font-extrabold text-[10px] uppercase text-left tracking-[0.1em]"
            >
              {t("actions.deselectAll")}
            </button>
          )}
          {departments.map(d => {
            const checked = value.includes(d.id as number);
            return (
              <label 
                key={d.id} 
                className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-colors ${checked ? "bg-[rgba(228,36,28,0.04)]" : "hover:bg-[rgba(0,0,0,0.02)]"}`}
                onClick={() => onChange(checked ? value.filter(v => v !== d.id) : [...value, d.id as number])}
              >
                <div className={`w-4 h-4 rounded-md flex items-center justify-center border-2 transition-all ${checked ? "bg-[var(--accent-crimson)] border-[var(--accent-crimson)]" : "border-[rgba(0,0,0,0.1)] bg-transparent"}`}>
                  {checked && <Check size={10} color="#fff" />}
                </div>
                <Text weight={checked ? 700 : 500}>{d.name}</Text>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};


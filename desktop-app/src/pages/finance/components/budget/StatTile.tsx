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
import type { Instance, BarSegment } from "./budgetUtils";
// ─── Refined Micro-Components ────────────────────────────────────────────────

export const StatTile: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="text-center px-6">
    <Text variant="small" weight={700} className="mb-3 tracking-[0.2em] uppercase text-[var(--text-muted)] opacity-50">{label}</Text>
    <div className="font-serif text-5xl text-[var(--text-main)] leading-none tracking-tighter">{value}</div>
  </div>
);


import React, { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { DepartmentCardView, type Department, type Employee, type Training } from "../components/DepartmentCardView";

const T = {
  bg: "var(--background)",
};

const DepartmentsPage: React.FC = () => {
  const queryClient = useQueryClient();

  // Fetch all required data in parallel
  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: employees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: trainings, isLoading: loadingTrainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: years, isLoading: loadingYears } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  // Map backend data to DepartmentCardView format
  const mappedDepts: Department[] = useMemo(() => (departments || []).map(d => ({
    id: d.id!,
    name: d.name
  })), [departments]);

  const mappedEmployees: Employee[] = useMemo(() => (employees || []).map(e => ({
    id: e.id!,
    name: e.name,
    department_id: e.department_id || ""
  })), [employees]);

  // Group assignments of the same training by year: one instance per
  // (training, year) whose `sous_direction_ids` lists every department
  // attached to that yearly instance (used for common formations shared
  // across multiple sub-directions).
  const mappedTrainings: Training[] = useMemo(() => (trainings || []).map(t => {
    const byYear = new Map<number, { id: number | string; deptIds: number[] }>();
    for (const a of assignments || []) {
      if (a.training_id !== t.id) continue;
      const b = byYear.get(a.year_id);
      if (b) {
        if (!b.deptIds.includes(a.department_id)) b.deptIds.push(a.department_id);
      } else {
        byYear.set(a.year_id, { id: a.id!, deptIds: [a.department_id] });
      }
    }
    return {
      id: t.id!,
      instances: Array.from(byYear.entries()).map(([year_id, b]) => ({
        id: b.id,
        sous_direction_ids: b.deptIds,
        annee_id: year_id,
      })),
    };
  }), [trainings, assignments]);

  const mappedYears = useMemo(() => (years || []).map(y => ({
    id: y.id!,
    annee: y.value
  })), [years]);

  const activeAnneeId = years?.find(y => y.value === new Date().getFullYear())?.id || years?.[0]?.id;

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["departments"] });
    queryClient.invalidateQueries({ queryKey: ["employees"] });
    queryClient.invalidateQueries({ queryKey: ["trainings"] });
    queryClient.invalidateQueries({ queryKey: ["years"] });
    queryClient.invalidateQueries({ queryKey: ["trainingAssignments"] });
  };

  if (loadingDepts || loadingEmployees || loadingTrainings || loadingYears || loadingAssignments) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '100px', gap: '16px', background: T.bg, minHeight: 'calc(100vh - 64px)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(24,22,15,0.08)', borderTopColor: 'oklch(0.48 0.14 35)', borderRadius: '50%' }} className="animate-spin" />
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'rgba(20,18,16,0.55)' }}>
          Chargement des unités...
        </p>
      </div>
    );
  }

  return (
    <div style={{ background: T.bg, margin: '-32px -36px', minHeight: 'calc(100vh - 64px)' }}>
      <DepartmentCardView 
        data={mappedDepts}
        personnes={mappedEmployees}
        formations={mappedTrainings}
        annees={mappedYears}
        activeAnneeId={activeAnneeId}
        onRefresh={handleRefresh}
      />
    </div>
  );
};

export default DepartmentsPage;

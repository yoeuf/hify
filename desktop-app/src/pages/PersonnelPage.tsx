import React, { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { PersonnelCardView, type Employee, type Department, type TrainingHistory } from "../components/PersonnelCardView";
import CreatePersonnel from "../components/CreatePersonnel";

const T = {
  bg: "var(--background)",
};

const PersonnelPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch all required data
  const { data: employees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees"],
    queryFn: api.employees.list,
  });

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: histories, isLoading: loadingHistories } = useQuery({
    queryKey: ["trainingHistories"],
    queryFn: api.trainingHistories.list,
  });

  const { data: budgetProfiles, isLoading: loadingBudgets } = useQuery({
    queryKey: ["budgetProfiles"],
    queryFn: api.budgetProfiles.list,
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["employees"] });
    queryClient.invalidateQueries({ queryKey: ["departments"] });
    queryClient.invalidateQueries({ queryKey: ["trainingHistories"] });
    queryClient.invalidateQueries({ queryKey: ["budgetProfiles"] });
  };

  // Map backend data
  const mappedEmployees: Employee[] = useMemo(() => (employees || []).map(e => ({
    id: e.id!,
    name: e.name,
    speciality: e.speciality,
    grade: e.grade,
    department_id: e.department_id || "",
    ate_status: e.ate_status,
    is_active: e.is_active
  })), [employees]);

  const mappedDepts: Department[] = useMemo(() => (departments || []).map(d => ({
    id: d.id!,
    name: d.name
  })), [departments]);

  const mappedHistories: TrainingHistory[] = useMemo(() => (histories || []).map(h => ({
    id: h.id!,
    employee_id: h.employee_id
  })), [histories]);

  const mappedBudgets = useMemo(() => (budgetProfiles || []).map(b => ({
    id: b.id!,
    name: b.name
  })), [budgetProfiles]);

  if (loadingEmployees || loadingDepts || loadingHistories || loadingBudgets) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '100px', gap: '16px', background: T.bg, minHeight: 'calc(100vh - 64px)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(24,22,15,0.08)', borderTopColor: 'oklch(0.48 0.14 35)', borderRadius: '50%' }} className="animate-spin" />
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'rgba(20,18,16,0.55)' }}>
          Chargement des effectifs...
        </p>
      </div>
    );
  }

  return (
    <div style={{ background: T.bg, margin: '-32px -36px', minHeight: 'calc(100vh - 64px)' }}>
      <PersonnelCardView 
        data={mappedEmployees}
        sousDirections={mappedDepts}
        historiques={mappedHistories}
        onRefresh={handleRefresh}
        onAdd={() => setIsModalOpen(true)}
      />

      {isModalOpen && (
        <CreatePersonnel 
          onClose={() => setIsModalOpen(false)}
          onRefresh={handleRefresh}
          sousDirections={mappedDepts}
          budgetProfiles={mappedBudgets}
        />
      )}
    </div>
  );
};

export default PersonnelPage;

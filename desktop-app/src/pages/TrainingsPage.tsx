import React, { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { FormationCardView, type Formation, type Instance } from "../components/FormationCardView";

import { useNavigate } from "react-router-dom";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@hify/ui";

const T = {
  bg: "var(--background)",
  primary: "var(--primary)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
};

const TrainingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch all required data
  const { data: trainings, isLoading: loadingTrainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.trainings.list,
  });

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const { data: years, isLoading: loadingYears } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["trainingAssignments"],
    queryFn: api.trainingAssignments.list,
  });

  // Map backend data to FormationCardView format
  const mappedData: Formation[] = useMemo(() => (trainings || []).map(t => {
    const instances: Instance[] = (assignments || [])
      .filter(a => a.training_id === t.id)
      .map(a => ({
        id: a.id!,
        sous_direction_id: a.department_id,
        annee_id: a.year_id,
        status: a.status.toUpperCase(),
        c: 1, 
        duree: `${a.duration_days} jours`,
        cout_stage_da: 0,
        frais_mission_da: 0,
        frais_hebt_rest_da: 0,
        frais_formation_da: 0
      }));

    return {
      id: t.id!,
      nature_specialite: t.title,
      formation_type: t.category.toUpperCase(),
      is_internal: t.is_internal,
      lieu: t.location || undefined,
      instances
    };
  }), [trainings, assignments]);

  const mappedDepts = useMemo(() => (departments || []).map(d => ({
    id: d.id!,
    name: d.name
  })), [departments]);

  const mappedYears = useMemo(() => (years || []).map(y => ({
    id: y.id!,
    annee: y.value
  })), [years]);

  const activeAnneeId = years?.find(y => y.value === new Date().getFullYear())?.id || years?.[0]?.id;

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["trainings"] });
    queryClient.invalidateQueries({ queryKey: ["departments"] });
    queryClient.invalidateQueries({ queryKey: ["years"] });
    queryClient.invalidateQueries({ queryKey: ["trainingAssignments"] });
  };

  if (loadingTrainings || loadingDepts || loadingYears || loadingAssignments) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '100px', gap: '16px', background: T.bg, minHeight: 'calc(100vh - 64px)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(24,22,15,0.08)', borderTopColor: 'oklch(0.48 0.14 35)', borderRadius: '50%' }} className="animate-spin" />
        <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'rgba(20,18,16,0.55)' }}>
          Chargement du catalogue...
        </p>
      </div>
    );
  }

  return (
    <div style={{ background: T.bg, margin: '-32px -36px', minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '40px 48px 0', display: 'flex', justifyContent: 'flex-end' }}>
        <Button 
          variant="secondary" 
          size="sm" 
          onClick={() => navigate("/import")}
          leftIcon={<FileSpreadsheet size={16} />}
        >
          Importer Plan de Formation
        </Button>
      </div>
      <div style={{ flex: 1 }}>
        <FormationCardView 
          data={mappedData}
          sousDirections={mappedDepts}
          annees={mappedYears}
          activeAnneeId={activeAnneeId}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  );
};

export default TrainingsPage;

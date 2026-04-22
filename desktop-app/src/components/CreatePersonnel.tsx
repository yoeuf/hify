import React, { useState, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { 
  Button, 
  Modal, 
  Input, 
  Select, 
  triggerToast,
  Badge
} from "@hify/ui";
import { PersonImport } from "./PersonImport";
import { User, Briefcase, Calendar, CheckCircle2 } from "lucide-react";

interface CreatePersonnelProps {
  onRefresh: () => void;
  onClose: () => void;
  sousDirections: { id: number | string; name: string }[];
  budgetProfiles?: { id: number | string; name: string }[];
}

export default function CreatePersonnel({ onRefresh, onClose, sousDirections, budgetProfiles = [] }: CreatePersonnelProps) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  
  const [personne, setPersonne] = useState({ 
    name: "", 
    speciality: "", 
    grade: "execution", 
    department_id: "",
    budget_profile_id: "",
    ate_status: "none",
    is_active: "true",
    start_date: ""
  });

  const gradeOptions = [
    { value: "cadre", label: "Cadre", subLabel: "Grade C" },
    { value: "maitrise", label: "Maîtrise", subLabel: "Grade M" },
    { value: "execution", label: "Exécution", subLabel: "Grade E" },
  ];

  const sdOptions = useMemo(() => [
    { value: "", label: "Aucune" },
    ...sousDirections.map(sd => ({ value: String(sd.id), label: sd.name }))
  ], [sousDirections]);

  const budgetOptions = useMemo(() => [
    { value: "", label: "Aucun" },
    ...budgetProfiles.map(bp => ({ value: String(bp.id), label: bp.name }))
  ], [budgetProfiles]);

  const ateOptions = [
    { value: "none", label: "Aucun" },
    { value: "active", label: "Actif" },
    { value: "inactive", label: "Inactif" },
  ];

  const activeOptions = [
    { value: "true", label: "Oui", subLabel: "Agent Actif" },
    { value: "false", label: "Non", subLabel: "Agent Inactif" },
  ];

  const createMutation = useMutation({
    mutationFn: api.employees.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setPersonne({ 
        name: "", speciality: "", grade: "execution", department_id: "",
        budget_profile_id: "", ate_status: "none", is_active: "true", start_date: ""
      });
      triggerToast("Agent ajouté avec succès !", "success");
      if (onRefresh) onRefresh();
    },
    onError: (err: any) => {
      triggerToast("Erreur: " + err.message, "error");
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    createMutation.mutate({
      name: personne.name,
      speciality: personne.speciality || undefined,
      grade: personne.grade as any,
      department_id: personne.department_id ? Number(personne.department_id) : undefined,
      budget_profile_id: personne.budget_profile_id ? Number(personne.budget_profile_id) : undefined,
      ate_status: personne.ate_status as any,
      is_active: personne.is_active === "true",
      start_date: personne.start_date || undefined
    });
    setLoading(false);
  };

  return (
    <Modal 
      isOpen={true} 
      onClose={onClose} 
      title="Ajouter du Personnel" 
      maxWidth="max-w-3xl"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button 
            onClick={handleSubmit} 
            isLoading={loading}
            className="min-w-[160px]"
            leftIcon={<CheckCircle2 size={18} />}
          >
            Enregistrer l'agent
          </Button>
        </div>
      }
    >
      <div className="space-y-10">
        {/* Import Section */}
        <div className="p-6 rounded-[24px] bg-[var(--surface-hover)] border-2 border-dashed border-[oklch(0.48_0.14_35)]/20 hover:border-[oklch(0.48_0.14_35)]/40 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-[var(--text-muted)] flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[oklch(0.48_0.14_35)] animate-pulse" />
              Importation Rapide
            </h3>
            <Badge variant="primary">Nouveau</Badge>
          </div>
          <PersonImport />
        </div>

        {/* Manual Form */}
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] opacity-50">
              Formulaire Manuel
            </h3>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)] ml-1">Nom & Prénom</label>
                <Input 
                  icon={User}
                  value={personne.name} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPersonne({...personne, name: e.target.value})} 
                  required 
                  placeholder="ex. Benali Mohamed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)] ml-1">Spécialité</label>
                <Input 
                  icon={Briefcase}
                  value={personne.speciality} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPersonne({...personne, speciality: e.target.value})} 
                  placeholder="ex. Technicien"
                />
              </div>

              <Select 
                label="Grade"
                options={gradeOptions}
                value={personne.grade}
                onChange={(val: string | number) => setPersonne({...personne, grade: String(val)})}
              />

              <Select 
                label="Sous-Direction"
                options={sdOptions}
                value={personne.department_id}
                onChange={(val: string | number) => setPersonne({...personne, department_id: String(val)})}
              />

              <Select 
                label="Profil Budgétaire"
                options={budgetOptions}
                value={personne.budget_profile_id}
                onChange={(val: string | number) => setPersonne({...personne, budget_profile_id: String(val)})}
              />

              <Select 
                label="Statut ATE"
                options={ateOptions}
                value={personne.ate_status}
                onChange={(val: string | number) => setPersonne({...personne, ate_status: String(val)})}
              />

              <Select 
                label="Actif"
                options={activeOptions}
                value={personne.is_active}
                onChange={(val: string | number) => setPersonne({...personne, is_active: String(val)})}
              />

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)] ml-1">Date de Recrutement</label>
                <Input 
                  type="date"
                  icon={Calendar}
                  value={personne.start_date} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPersonne({...personne, start_date: e.target.value})} 
                />
              </div>
            </div>
          </form>
        </div>
      </div>
    </Modal>
  );
}

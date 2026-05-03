import React, { useState, useEffect } from "react";
import { 
  FileSpreadsheet, Users, UserCheck, RefreshCw, 
  ChevronRight, ArrowRight, Settings2, UploadCloud, Undo2,
  AlertCircle
} from "lucide-react";
import FormationPlanImporter from "../../components/importers/FormationPlanImporter";
import PersonnelImporter from "../../components/importers/PersonnelImporter";
import TeachersImporter from "../../components/importers/TeachersImporter";
import RecurringProgramsImporter from "../../components/importers/RecurringProgramsImporter";

import { useToast } from "../../components/ui/toast-tsx";

// New Design System Components
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { 
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell 
} from "../../components/ui/Table";

type TabType = "formation" | "personnel" | "teachers" | "recurring";
type StageType = "config" | "import";

const DEFAULT_MAPPINGS: Record<TabType, Record<string, string>> = {
  formation: {
    title: "Nature & Spécialité",
    location: "Lieu",
    duration: "Durée Jrs",
    quota_cadre: "Cadre",
    quota_maitrise: "Maitrise",
    quota_execution: "Execution",
    budget: "Budget DA",
  },
  personnel: {
    name: "Nom",
    speciality: "Spécialité",
    grade: "Rang",
    department_id: "ID Direction",
    ate_status: "ATE",
    is_active: "Actif",
    start_date: "Date d'Entrée",
    sub_department: "ID Département",
    job_title: "Poste de Travail",
    birth_date: "Date de Naissance",
    diploma: "Diplôme",
    diploma_date: "Date du Diplôme",
  },
  teachers: {
    name: "Nom",
    email: "Email",
    phone: "Téléphone",
  },
  recurring: {
    name: "Nom",
    hours: "Heures",
    recurrence: "Récurrence",
    target_group: "Groupe",
  }
};

const DataImport: React.FC = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabType>("formation");
  const [stage, setStage] = useState<StageType>("config");
  const [mappings, setMappings] = useState(DEFAULT_MAPPINGS);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem("hify_import_mappings");
    if (saved) {
      try {
        setMappings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load mappings", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("hify_import_mappings", JSON.stringify(mappings));
  }, [mappings]);

  const TAB_OPTIONS: { value: TabType; label: string; icon: React.ReactNode; desc: string }[] = [
    { value: "formation",  label: "Plan de Formation",   icon: <FileSpreadsheet size={18} />, desc: "Budgets et catalogue annuel" },
    { value: "personnel",  label: "Personnel",           icon: <Users size={18} />,           desc: "Effectif et grades" },
    { value: "teachers",   label: "Formateurs",          icon: <UserCheck size={18} />,       desc: "Base de données externes" },
    { value: "recurring",  label: "Prog. Récurrents",    icon: <RefreshCw size={18} />,       desc: "Programmes ATE standard" },
  ];

  const updateMapping = (key: string, value: string) => {
    setMappings(prev => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        [key]: value
      }
    }));
  };

  const resetMapping = () => {
    setMappings(prev => ({
      ...prev,
      [activeTab]: DEFAULT_MAPPINGS[activeTab]
    }));
    toast.info("Mappage réinitialisé", { description: "Les colonnes par défaut ont été restaurées." });
  };

  // Validation
  const currentMapping = mappings[activeTab];
  const mappedValues = Object.values(currentMapping);
  const duplicates = mappedValues.filter((v, i) => mappedValues.indexOf(v) !== i && v !== "");
  const hasEmpty = mappedValues.some(v => v.trim() === "");
  const isValid = duplicates.length === 0 && !hasEmpty;

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">
        {/* Header Section (Static) */}
        <header className="flex-none">
          <Heading level={1}>
            Importation <span className="text-[var(--accent-crimson)]">{TAB_OPTIONS.find(o => o.value === activeTab)?.label}</span>
          </Heading>
          
          <div className="flex items-center gap-3 mt-4">
            <div className={`flex items-center gap-2 text-[13px] font-bold ${stage === "config" ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}`}>
              <Settings2 size={14} /> Configuration
            </div>
            <ArrowRight size={14} className="text-[var(--border-strong)]" />
            <div className={`flex items-center gap-2 text-[13px] font-bold ${stage === "import" ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}`}>
              <UploadCloud size={14} /> Importation
            </div>
          </div>
        </header>

        {/* Viewport-Locked Flex Layout */}
        <div className="flex flex-col lg:flex-row gap-8 items-start flex-1 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {/* Main Content Area - Internal Scroll */}
          <div className="w-full lg:flex-[14] h-full overflow-y-auto pr-4 custom-scrollbar">
            {stage === "config" ? (
              <Stack gap={24}>
                <div className="flex items-center justify-between">
                  <Heading level={3}>Mappage des colonnes</Heading>
                  <Button variant="ghost" size="sm" onClick={resetMapping}>
                    Réinitialiser
                  </Button>
                </div>
                
                <div className="max-h-[55vh] overflow-y-auto pr-2 custom-scrollbar">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Champ Interne</TableHead>
                        <TableHead>Colonne Excel</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(currentMapping).map(([key, label]) => {
                        const isDuplicate = duplicates.includes(label);
                        const isEmpty = label.trim() === "";
                        return (
                          <TableRow key={key}>
                            <TableCell>
                              <Text weight={600}>{key}</Text>
                            </TableCell>
                            <TableCell>
                              <div className="relative">
                                <Input 
                                  value={label}
                                  isError={isDuplicate || isEmpty}
                                  onChange={(e) => updateMapping(key, e.target.value)}
                                  placeholder="Entrez le nom de la colonne..."
                                />
                                {(isDuplicate || isEmpty) && (
                                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--accent-crimson)]">
                                    <AlertCircle size={16} />
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </Stack>
            ) : (
              <Stack gap={24}>
                <div>
                  <Button variant="secondary" size="sm" onClick={() => setStage("config")} leftIcon={<Undo2 size={14} />}>
                    Retour à la configuration
                  </Button>
                </div>
                <div className="max-w-[900px]">
                  {activeTab === "formation" && (
                    <FormationPlanImporter 
                      columnMapping={mappings.formation}
                      onComplete={() => console.log("Formation import complete")} 
                    />
                  )}
                  {activeTab === "personnel" && (
                    <PersonnelImporter 
                      columnMapping={mappings.personnel}
                      onComplete={() => console.log("Personnel import complete")} 
                    />
                  )}
                  {activeTab === "teachers" && (
                    <TeachersImporter 
                      columnMapping={mappings.teachers}
                      onComplete={() => console.log("Teachers import complete")} 
                    />
                  )}
                  {activeTab === "recurring" && (
                    <RecurringProgramsImporter 
                      columnMapping={mappings.recurring}
                      onComplete={() => console.log("Recurring programs import complete")} 
                    />
                  )}
                </div>
              </Stack>
            )}
          </div>

          {/* Template Preview Column - Internal Scroll */}
          <div className="w-full lg:flex-[5] lg:min-w-[320px] h-full overflow-y-auto pr-2 custom-scrollbar">
            <Stack gap={16}>
              <Text variant="small">Aperçu</Text>
              <Card variant="normal">
                <Card.Content>
                  <Stack gap={10}>
                    {Object.entries(currentMapping).slice(0, 5).map(([key, label], i) => (
                      <div key={i} className="flex gap-4">
                        <div className="text-[var(--accent-crimson)] mt-1">
                          {duplicates.includes(label) ? <AlertCircle size={14} /> : <ChevronRight size={14} />}
                        </div>
                        <div>
                          <Text weight={700} className={duplicates.includes(label) ? "text-[var(--accent-crimson)]" : ""}>
                            {label || "Non défini"}
                          </Text>
                          <Text variant="muted" className="text-[11px]">{key}</Text>
                        </div>
                      </div>
                    ))}
                  </Stack>

                  {stage === "config" && (
                    <Button 
                      className="w-full mt-8"
                      variant={isValid ? "primary" : "secondary"}
                      disabled={!isValid}
                      onClick={() => setStage("import")}
                      rightIcon={<ArrowRight size={18} />}
                    >
                      {isValid ? "Valider le mappage" : "Mappage invalide"}
                    </Button>
                  )}
                </Card.Content>
              </Card>
            </Stack>
          </div>

          {/* Sidebar Column - Internal Scroll */}
          <div className="w-full lg:w-fit h-full overflow-y-auto pr-2 custom-scrollbar">
            <Stack gap={16}>
              <Text variant="small">Menu</Text>
              <Card className="w-full overflow-hidden">
                <div className="p-2">
                  {TAB_OPTIONS.map((opt) => {
                    const optMapping = mappings[opt.value];
                    const optValues = Object.values(optMapping);
                    const isOptValid = !optValues.some(v => v.trim() === "") && 
                                      optValues.filter((v, i) => optValues.indexOf(v) !== i).length === 0;

                    return (
                      <button
                        key={opt.value}
                        onClick={() => { setActiveTab(opt.value); setStage("config"); }}
                        className={`
                          flex items-center gap-4 w-full p-3 px-6 rounded-xl transition-all duration-200 whitespace-nowrap
                          ${activeTab === opt.value ? "bg-[rgba(228,36,28,0.06)] text-[var(--accent-crimson)]" : "text-[var(--text-main)] hover:bg-[var(--surface-hover)]"}
                        `}
                      >
                        <div className="w-5 shrink-0 flex items-center justify-center">
                          <span className={activeTab === opt.value ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}>
                            {opt.icon}
                          </span>
                        </div>
                        <span className="font-bold text-[12px] flex-1 text-left leading-tight">{opt.label}</span>
                        <div className="w-5 shrink-0 flex items-center justify-center">
                          {isOptValid && (
                            <div className="text-[var(--color-ok)] opacity-80">
                              <RefreshCw size={10} className={activeTab === opt.value && stage === "import" ? "animate-spin" : ""} />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </Stack>
          </div>

        </div>
      </Stack>
    </PageWrapper>
  );
};

export default DataImport;

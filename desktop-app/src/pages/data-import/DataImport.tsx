import React, { useState, useEffect, useMemo } from "react";
import { 
  FileSpreadsheet, Users, UserCheck, RefreshCw, 
  ChevronRight, ArrowRight, Settings2, UploadCloud, Undo2,
  AlertCircle
} from "lucide-react";
import { useTranslation } from "l_i18n";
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

const DataImport: React.FC = () => {
  const toast = useToast();
  const { t } = useTranslation("dataImport");
  
  const DEFAULT_MAPPINGS: Record<TabType, Record<string, string>> = useMemo(() => ({
    formation: {
      title: t("titleField"),
      location: t("locationField"),
      duration: t("durationField"),
      quota_cadre: t("cadreField"),
      quota_maitrise: t("maitriseField"),
      quota_execution: t("executionField"),
      budget: t("budgetField"),
    },
    personnel: {
      id: t("idField"),
      name: t("nameField"),
      speciality: t("specialityField"),
      grade: t("gradeField"),
      department_id: t("departmentIdField"),
      ate_status: t("ateStatusField"),
      is_active: t("isActiveField"),
      start_date: t("startDateField"),
      sub_department: t("subDepartmentIdField"),
      job_title: t("jobTitleField"),
      birth_date: t("birthDateField"),
      diploma: t("diplomaField"),
      diploma_date: t("diplomaDateField"),
    },
    teachers: {
      name: t("nameField"),
      email: t("emailField"),
      phone: t("phoneField"),
    },
    recurring: {
      name: t("nameField"),
      hours: t("hoursField"),
      recurrence: t("recurrenceField"),
      target_group: t("groupField"),
    }
  }), [t]);

  const [activeTab, setActiveTab] = useState<TabType>("formation");
  const [stage, setStage] = useState<StageType>("config");
  const [mappings, setMappings] = useState(DEFAULT_MAPPINGS);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem("hify_import_mappings_v4");
    if (saved) {
      try {
        setMappings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load mappings", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("hify_import_mappings_v4", JSON.stringify(mappings));
  }, [mappings]);

  const TAB_OPTIONS: { value: TabType; label: string; icon: React.ReactNode; desc: string }[] = [
    { value: "formation",  label: t("formationPlan"),      icon: <FileSpreadsheet size={18} />, desc: t("formationPlanDesc") },
    { value: "personnel",  label: t("personnel"),          icon: <Users size={18} />,           desc: t("personnelDesc") },
    { value: "teachers",   label: t("teachers"),           icon: <UserCheck size={18} />,       desc: t("teachersDesc") },
    { value: "recurring",  label: t("recurringPrograms"), icon: <RefreshCw size={18} />,       desc: t("recurringProgramsDesc") },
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
    toast.info(t("toastMappingReset"), { description: t("toastMappingResetDesc") });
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
            {t("importation")} <span className="text-[var(--accent-crimson)]">{TAB_OPTIONS.find(o => o.value === activeTab)?.label}</span>
          </Heading>
          
          <div className="flex items-center gap-3 mt-4">
            <div className={`flex items-center gap-2 text-[13px] font-bold ${stage === "config" ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}`}>
              <Settings2 size={14} /> {t("configuration")}
            </div>
            <ArrowRight size={14} className="text-[var(--border-strong)]" />
            <div className={`flex items-center gap-2 text-[13px] font-bold ${stage === "import" ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}`}>
              <UploadCloud size={14} /> {t("importation")}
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
                  <Heading level={3}>{t("columnMapping")}</Heading>
                  <Button variant="ghost" size="sm" onClick={resetMapping}>
                    {t("reset")}
                  </Button>
                </div>
                
                <div className="max-h-[55vh] overflow-y-auto pr-2 custom-scrollbar">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("internalField")}</TableHead>
                        <TableHead>{t("excelColumn")}</TableHead>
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
                                  placeholder={t("enterColumnPlaceholder")}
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
                    {t("backToConfig")}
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
              <Text variant="small">{t("preview")}</Text>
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
                            {label || t("notDefined")}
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
                      {isValid ? t("validateMapping") : t("invalidMapping")}
                    </Button>
                  )}
                </Card.Content>
              </Card>
            </Stack>
          </div>

          {/* Sidebar Column - Internal Scroll */}
          <div className="w-full lg:w-fit h-full overflow-y-auto pr-2 custom-scrollbar">
            <Stack gap={16}>
              <Text variant="small">{t("menu")}</Text>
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

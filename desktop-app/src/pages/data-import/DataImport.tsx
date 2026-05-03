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

import { T, serif, sans } from "../../lib/tokens";
import { useToast } from "../../components/ui/toast-tsx";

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
    <div style={{ minHeight: "100vh", background: "#fbfcfd", padding: "40px 60px 100px" }}>
      {/* Header Section */}
      <div style={{ marginBottom: 60, marginLeft: 0 }}>
        <h1 style={{ fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: "-0.03em", margin: 0, fontWeight: 400, color: T.ink }}>
          Importation <span style={{ fontStyle: "italic", color: T.primary }}>{TAB_OPTIONS.find(o => o.value === activeTab)?.label}</span>
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
          <div style={{ 
            display: "flex", alignItems: "center", gap: 8, 
            fontSize: 13, fontWeight: 600,
            color: stage === "config" ? T.primary : T.muted 
          }}>
            <Settings2 size={14} /> Configuration
          </div>
          <ArrowRight size={14} style={{ color: T.borderStrong }} />
          <div style={{ 
            display: "flex", alignItems: "center", gap: 8, 
            fontSize: 13, fontWeight: 600,
            color: stage === "import" ? T.primary : T.muted 
          }}>
            <UploadCloud size={14} /> Importation
          </div>
        </div>
      </div>

      {/* 3-Column Layout */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "1fr 320px 240px", 
        gap: 32,
        maxWidth: 1500,
        marginLeft: 0,
        alignItems: "start"
      }}>
        {/* Main Content Area */}
        <div style={{ animation: "fnavFadeIn 400ms ease-out" }}>
          <style>{`@keyframes fnavFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }`}</style>

          {stage === "config" ? (
            <div>
              <div style={{ height: 32, display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Mappage des colonnes</h3>
                <button 
                  onClick={resetMapping}
                  style={{ background: "none", border: "none", color: T.primary, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                >
                  Réinitialiser
                </button>
              </div>
              
              <div style={{ 
                background: "#fff", 
                border: `1px solid ${T.border}`, 
                borderRadius: 20, 
                overflow: "hidden",
                boxShadow: "0 4px 30px rgba(0,0,0,0.04)"
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead style={{ background: "#f8fafc" }}>
                    <tr>
                      <th style={{ textAlign: "left", padding: "20px 28px", fontSize: 11, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>Champ Interne</th>
                      <th style={{ textAlign: "left", padding: "20px 28px", fontSize: 11, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>Colonne Excel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(currentMapping).map(([key, label], idx) => {
                      const isDuplicate = duplicates.includes(label);
                      const isEmpty = label.trim() === "";
                      return (
                        <tr key={key} style={{ borderTop: idx > 0 ? `1px solid ${T.border}` : "none" }}>
                          <td style={{ padding: "20px 28px" }}>
                            <div style={{ fontWeight: 600, fontSize: 14, color: T.ink }}>{key}</div>
                          </td>
                          <td style={{ padding: "14px 28px" }}>
                            <div style={{ position: "relative" }}>
                              <input 
                                type="text" 
                                value={label}
                                onChange={(e) => updateMapping(key, e.target.value)}
                                style={{
                                  width: "100%",
                                  padding: "12px 16px",
                                  borderRadius: 10,
                                  border: `1px solid ${isDuplicate || isEmpty ? T.primary : T.border}`,
                                  fontSize: 14,
                                  background: isDuplicate || isEmpty ? "rgba(228,36,28,0.02)" : "#fbfcfd",
                                  outline: "none",
                                  transition: "all 0.2s",
                                  color: T.ink
                                }}
                                onFocus={(e) => {
                                  e.currentTarget.style.borderColor = T.primary;
                                  e.currentTarget.style.background = "#fff";
                                  e.currentTarget.style.boxShadow = `0 0 0 3px ${T.primary}15`;
                                }}
                                onBlur={(e) => {
                                  e.currentTarget.style.borderColor = isDuplicate || isEmpty ? T.primary : T.border;
                                  e.currentTarget.style.background = isDuplicate || isEmpty ? "rgba(228,36,28,0.02)" : "#fbfcfd";
                                  e.currentTarget.style.boxShadow = "none";
                                }}
                              />
                              {(isDuplicate || isEmpty) && (
                                <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: T.primary }}>
                                  <AlertCircle size={16} />
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 32, display: "flex", justifyContent: "flex-end" }}>
                {/* Button moved to preview card */}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 24 }}>
                <button 
                  onClick={() => setStage("config")}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 20px", borderRadius: 10,
                    border: `1px solid ${T.border}`, background: "#fff",
                    fontSize: 13, fontWeight: 600, color: T.muted,
                    cursor: "pointer", transition: "all 0.2s",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.02)"
                  }}
                >
                  <Undo2 size={14} /> Retour à la configuration
                </button>
              </div>
              <div style={{ maxWidth: 900 }}>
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
            </div>
          )}
        </div>

        {/* Template Preview Column */}
        <div>
          <div style={{ height: 32, display: "flex", alignItems: "center", marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, textTransform: "uppercase", color: T.muted, letterSpacing: "0.05em" }}>Aperçu</h4>
          </div>
          <div style={{ padding: 28, borderRadius: 20, background: "rgba(24,22,15,0.03)", border: `1px solid ${T.border}` }}>
            <p style={{ fontSize: 13, color: T.ink2, lineHeight: 1.6, margin: "0 0 20px" }}>
              Correspondance entre vos colonnes Excel et le système.
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 14 }}>
              {Object.entries(currentMapping).slice(0, 6).map(([key, label], i) => (
                <li key={i} style={{ display: "flex", gap: 12, fontSize: 13, color: T.ink }}>
                  <div style={{ color: duplicates.includes(label) ? T.primary : T.primary, marginTop: 2 }}>
                    {duplicates.includes(label) ? <AlertCircle size={14} /> : <ChevronRight size={14} />}
                  </div>
                  <div>
                    <strong style={{ display: "block", marginBottom: 2, color: duplicates.includes(label) ? T.primary : T.ink }}>{label}</strong>
                    <span style={{ color: T.muted, fontSize: 11 }}>{key}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {stage === "config" && (
            <button 
              onClick={() => setStage("import")}
              disabled={!isValid}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
                width: "100%", padding: "16px 24px", borderRadius: 14,
                background: isValid ? T.primary : T.muted, color: "#fff",
                border: "none", fontSize: 14, fontWeight: 700,
                cursor: isValid ? "pointer" : "not-allowed", 
                boxShadow: isValid ? `0 8px 20px ${T.primary}33` : "none",
                transition: "all 0.2s",
                marginTop: 24,
                opacity: isValid ? 1 : 0.6
              }}
              onMouseEnter={(e) => isValid && (e.currentTarget.style.transform = "translateY(-2px)")}
              onMouseLeave={(e) => isValid && (e.currentTarget.style.transform = "none")}
            >
              {isValid ? "Valider le mappage" : "Mappage invalide"} <ArrowRight size={18} />
            </button>
          )}
        </div>

        {/* Sidebar Column */}
        <div>
          <div style={{ height: 32, display: "flex", alignItems: "center", marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, textTransform: "uppercase", color: T.muted, letterSpacing: "0.05em" }}>Menu</h4>
          </div>
          <div style={{ 
            background: "#fff",
            borderRadius: 24,
            boxShadow: "0 10px 40px rgba(0,0,0,0.08)",
            border: `1px solid ${T.border}`,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            width: 240,
          }}>
            <div style={{ padding: "20px 20px 12px", background: "rgba(24,22,15,0.01)", borderBottom: `1px solid ${T.border}` }}>
              <h2 style={{ fontFamily: serif, fontSize: 20, margin: 0, color: T.primary }}>hify</h2>
            </div>

            <div style={{ flex: 1, padding: "8px" }}>
              {TAB_OPTIONS.map((opt) => {
                const optMapping = mappings[opt.value];
                const optValues = Object.values(optMapping);
                const isOptValid = !optValues.some(v => v.trim() === "") && 
                                  optValues.filter((v, i) => optValues.indexOf(v) !== i).length === 0;

                return (
                  <button
                    key={opt.value}
                    onClick={() => { setActiveTab(opt.value); setStage("config"); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      background: activeTab === opt.value ? "rgba(228,36,28,0.06)" : "transparent",
                      color: activeTab === opt.value ? T.primary : T.ink,
                      transition: "all 0.2s",
                      marginBottom: 2,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ color: activeTab === opt.value ? T.primary : T.muted }}>
                        {opt.icon}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{opt.label}</span>
                    </div>
                    {isOptValid && (
                      <div style={{ color: "#22c55e", opacity: 0.8 }}>
                        <RefreshCw size={10} className={activeTab === opt.value && stage === "import" ? "animate-spin" : ""} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default DataImport;

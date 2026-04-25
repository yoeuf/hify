import React, { useState } from "react";
import { FileSpreadsheet, Users, ChevronRight, UserCheck, RefreshCw, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BackSlideButton } from "../components/CollectionButtons";
import FormationPlanImporter from "../components/FormationPlanImporter";
import PersonnelImporter from "../components/PersonnelImporter";
import TeachersImporter from "../components/TeachersImporter";
import RecurringProgramsImporter from "../components/RecurringProgramsImporter";

const T = {
  bg: "var(--background)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
  border: "var(--border)",
};

const DataImport: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"formation" | "personnel" | "teachers" | "recurring">("formation");
  const [dropOpen, setDropOpen] = useState(false);

  const TAB_OPTIONS: { value: typeof activeTab; label: string; icon: React.ReactNode }[] = [
    { value: "formation",  label: "Plan de Formation",   icon: <FileSpreadsheet size={15} /> },
    { value: "personnel",  label: "Personnel (RH)",      icon: <Users size={15} /> },
    { value: "teachers",   label: "Formateurs",          icon: <UserCheck size={15} /> },
    { value: "recurring",  label: "Prog. Récurrents",    icon: <RefreshCw size={15} /> },
  ];
  const activeOption = TAB_OPTIONS.find((o) => o.value === activeTab)!;

  return (
    <div
      style={{
        background: T.bg,
        margin: "-32px -36px",
        minHeight: "calc(100vh - 64px)",
        padding: "48px",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 48 }}>
          <BackSlideButton 
            onClick={() => navigate(-1)} 
            label="Retour" 
            style={{ marginBottom: 16 }}
          />
          
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
            <div>
              <h1
                style={{
                  fontFamily: "Instrument Serif",
                  fontSize: 56,
                  fontWeight: 400,
                  margin: "0 0 12px",
                  lineHeight: 1,
                }}
              >
                Centre d'importation <span style={{ fontStyle: "italic", color: T.primary }}>Excel</span>
              </h1>
              <p style={{ color: T.ink2, fontSize: 17, maxWidth: 600, margin: 0 }}>
                Intégrez massivement vos données RH et budgétaires. Nos algorithmes de parsing 
                transforment vos feuilles de calcul en entités structurées.
              </p>
            </div>
            
            {/* Tab Switcher — dropdown */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setDropOpen((o) => !o)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "10px 16px", borderRadius: 12,
                  border: `1px solid ${T.border}`,
                  background: "#fff", cursor: "pointer",
                  fontSize: 14, fontWeight: 600, color: T.primary,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                  minWidth: 210,
                }}
              >
                <span style={{ color: T.primary }}>{activeOption.icon}</span>
                <span style={{ flex: 1, textAlign: "left" }}>{activeOption.label}</span>
                <ChevronDown
                  size={15}
                  style={{
                    color: T.muted,
                    transform: dropOpen ? "rotate(180deg)" : "none",
                    transition: "transform 180ms ease",
                  }}
                />
              </button>

              {dropOpen && (
                <>
                  <div
                    style={{ position: "fixed", inset: 0, zIndex: 10 }}
                    onClick={() => setDropOpen(false)}
                  />
                  <div style={{
                    position: "absolute", top: "calc(100% + 6px)", right: 0,
                    background: "#fff", borderRadius: 14,
                    border: `1px solid ${T.border}`,
                    boxShadow: "0 8px 32px rgba(0,0,0,0.10)",
                    padding: 6, zIndex: 20, minWidth: 210,
                  }}>
                    {TAB_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => { setActiveTab(opt.value); setDropOpen(false); }}
                        style={{
                          display: "flex", alignItems: "center", gap: 10,
                          width: "100%", padding: "9px 12px", borderRadius: 9,
                          border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500,
                          background: activeTab === opt.value ? `rgba(228,36,28,0.06)` : "transparent",
                          color: activeTab === opt.value ? T.primary : T.ink,
                          textAlign: "left",
                        }}
                      >
                        <span style={{ color: activeTab === opt.value ? T.primary : T.muted }}>
                          {opt.icon}
                        </span>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Content */}
        <div style={{ animation: "fnavFadeIn 400ms ease-out" }}>
          <style>{`@keyframes fnavFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }`}</style>
          
          {activeTab === "formation" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 32 }}>
              <FormationPlanImporter onComplete={() => console.log("Formation import complete")} />
              <SidebarInfo
                title="Plan de Formation"
                description="Ce module analyse les budgets annuels de formation. Il crée les sous-directions, les exercices fiscaux et peuple le catalogue de formations."
                items={[
                  "Extraction automatique des méta-données",
                  "Validation de cohérence budgétaire",
                  "Détection des doublons",
                  "Support formats .xlsx et .xls",
                ]}
              />
            </div>
          )}
          {activeTab === "personnel" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 32 }}>
              <PersonnelImporter onComplete={() => console.log("Personnel import complete")} />
              <SidebarInfo
                title="Données RH"
                description="Importez votre effectif complet. Ce parseur intelligent gère les grades, les spécialités et l'historique d'entrée."
                items={[
                  "Mapping automatique des colonnes",
                  "Normalisation des noms et grades",
                  "Validation des dates d'entrée",
                  "Traitement des statuts ATE",
                ]}
              />
            </div>
          )}
          {activeTab === "teachers" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 32 }}>
              <TeachersImporter onComplete={() => console.log("Teachers import complete")} />
              <SidebarInfo
                title="Formateurs"
                description="Intégrez votre liste de formateurs externes. Le système dédoublonne automatiquement par nom et marque chaque entrée comme formateur externe actif."
                items={[
                  "Colonnes : name, email, phone",
                  "Dédoublonnage automatique par nom",
                  "Marquage is_external = true",
                  "Support formats .xlsx et .xls",
                ]}
              />
            </div>
          )}
          {activeTab === "recurring" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 32 }}>
              <RecurringProgramsImporter onComplete={() => console.log("Recurring programs import complete")} />
              <SidebarInfo
                title="Programmes Récurrents"
                description="Importez vos modules de formation récurrents ATE. Chaque programme est créé avec le groupe cible ate et dédoublonné automatiquement par nom."
                items={[
                  "Colonnes : name, hours, recurrence",
                  "Groupe cible : ate (fixe)",
                  "Dédoublonnage automatique par nom",
                  "Support formats .xlsx et .xls",
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


const SidebarInfo: React.FC<{ title: string; description: string; items: string[] }> = ({ title, description, items }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
    <div>
      <h4 style={{ fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted, marginBottom: 12 }}>À propos</h4>
      <p style={{ fontSize: 14, color: T.ink2, lineHeight: 1.6, margin: 0 }}>{description}</p>
    </div>
    
    <div>
      <h4 style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted, marginBottom: 16 }}>Fonctionnalités</h4>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((item, i) => (
          <li key={i} style={{ display: "flex", gap: 10, fontSize: 13, color: T.ink }}>
            <div style={{ color: T.primary, marginTop: 2 }}><ChevronRight size={14} /></div>
            {item}
          </li>
        ))}
      </ul>
    </div>
    
    <div style={{ 
      marginTop: "auto", 
      padding: 20, 
      borderRadius: 16, 
      background: "linear-gradient(135deg, var(--primary), #A51A14)",
      color: "#fff"
    }}>
      <h5 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 600 }}>Besoin d'aide ?</h5>
      <p style={{ margin: 0, fontSize: 13, opacity: 0.8, lineHeight: 1.5 }}>
        Téléchargez nos guides d'importation pour structurer vos fichiers Excel selon nos standards.
      </p>
    </div>
  </div>
);

export default DataImport;

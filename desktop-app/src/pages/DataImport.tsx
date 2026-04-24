import React, { useState } from "react";
import { ArrowLeft, FileSpreadsheet, Users, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BackSlideButton } from "../components/CollectionButtons";
import FormationPlanImporter from "../components/FormationPlanImporter";
import PersonnelImporter from "../components/PersonnelImporter";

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
  const [activeTab, setActiveTab] = useState<"formation" | "personnel">("formation");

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
            
            {/* Tab Switcher */}
            <div style={{ 
              display: "flex", 
              background: "rgba(0,0,0,0.03)", 
              padding: 4, 
              borderRadius: 14,
              border: `1px solid ${T.border}`,
            }}>
              <TabBtn 
                active={activeTab === "formation"} 
                onClick={() => setActiveTab("formation")}
                icon={<FileSpreadsheet size={16} />}
                label="Plan de Formation"
              />
              <TabBtn 
                active={activeTab === "personnel"} 
                onClick={() => setActiveTab("personnel")}
                icon={<Users size={16} />}
                label="Personnel (RH)"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Content */}
        <div style={{ animation: "fnavFadeIn 400ms ease-out" }}>
          <style>{`@keyframes fnavFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }`}</style>
          
          {activeTab === "formation" ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 32 }}>
              <FormationPlanImporter onComplete={() => console.log("Formation import complete")} />
              <SidebarInfo 
                title="Plan de Formation"
                description="Ce module analyse les budgets annuels de formation. Il crée les sous-directions, les exercices fiscaux et peuple le catalogue de formations."
                items={[
                  "Extraction automatique des méta-données",
                  "Validation de cohérence budgétaire",
                  "Détection des doublons",
                  "Support formats .xlsx et .xls"
                ]}
              />
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 32 }}>
              <PersonnelImporter onComplete={() => console.log("Personnel import complete")} />
              <SidebarInfo 
                title="Données RH"
                description="Importez votre effectif complet. Ce parseur intelligent gère les grades, les spécialités et l'historique d'entrée."
                items={[
                  "Mapping automatique des colonnes",
                  "Normalisation des noms et grades",
                  "Validation des dates d'entrée",
                  "Traitement des statuts ATE"
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TabBtn: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ 
  active, onClick, icon, label 
}) => (
  <button
    onClick={onClick}
    style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "8px 16px",
      borderRadius: 10,
      border: "none",
      cursor: "pointer",
      background: active ? "#fff" : "transparent",
      color: active ? T.primary : T.muted,
      fontSize: 13,
      fontWeight: 600,
      boxShadow: active ? "0 4px 12px rgba(0,0,0,0.05)" : "none",
      transition: "all 200ms ease",
    }}
  >
    {icon}
    {label}
  </button>
);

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

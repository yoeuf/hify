import React from "react";
import ExcelImport from "../components/LegacyExcelImport/ExcelImport";
import ExcelImporter from "../components/ExcelImporter";
import { api } from "../lib/api";
import { 
  Database, 
  ArrowLeft, 
  GraduationCap, 
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const T = {
  bg: "var(--background)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
};

const DataImport: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ background: T.bg, margin: "-32px -36px", minHeight: "calc(100vh - 64px)", padding: "48px" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <button 
            onClick={() => navigate(-1)}
            style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: 8, 
              background: "none", 
              border: "none", 
              color: T.muted, 
              fontSize: 12, 
              fontWeight: 700, 
              textTransform: "uppercase", 
              letterSpacing: "0.1em", 
              cursor: "pointer",
              marginBottom: 16,
              padding: 0
            }}
          >
            <ArrowLeft size={14} /> Retour
          </button>
          <h1 style={{ fontFamily: "Instrument Serif", fontSize: 48, fontWeight: 400, margin: "0 0 8px" }}>
            Importation de <span style={{ fontStyle: "italic", color: T.primary }}>données</span>
          </h1>
          <p style={{ color: T.ink2, fontSize: 15, maxWidth: 600 }}>
            Utilisez les outils ci-dessous pour charger massivement vos données depuis des fichiers Excel. 
            Le format "Plan de Formation" est recommandé pour les affectations annuelles.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 32 }}>
          {/* Specific Plan Importer */}
          <section>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(24,22,15,0.05)", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary }}>
                <GraduationCap size={18} />
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Plan de Formation (Affectations)</h2>
            </div>
            <ExcelImport onComplete={() => console.log("Import complete")} />
          </section>

          <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "16px 0" }} />

          {/* Generic Importers */}
          <section>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(24,22,15,0.05)", display: "flex", alignItems: "center", justifyContent: "center", color: T.primary }}>
                <Database size={18} />
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Importations de Base (Données de Référence)</h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(450px, 1fr))", gap: 24 }}>
              <ExcelImporter 
                entityName="Départements"
                icon="🏢"
                columns={[
                  { key: "name", header: "Nom du Département", type: "text", required: true }
                ]}
                createFn={(data) => api.departments.create(data as any)}
              />

              <ExcelImporter 
                entityName="Formations"
                icon="📚"
                columns={[
                  { key: "title", header: "Titre", type: "text", required: true },
                  { key: "category", header: "Catégorie", type: "enum", enumValues: ["common", "specific"], required: true },
                  { key: "is_internal", header: "Interne", type: "boolean", required: true },
                  { key: "location", header: "Lieu", type: "text" }
                ]}
                createFn={(data) => api.trainings.create(data as any)}
              />

              <ExcelImporter 
                entityName="Employés"
                icon="👤"
                columns={[
                  { key: "name", header: "Nom Complet", type: "text", required: true },
                  { key: "grade", header: "Grade", type: "enum", enumValues: ["cadre", "maitrise", "execution"], required: true },
                  { key: "ate_status", header: "Statut ATE", type: "enum", enumValues: ["none", "active", "inactive"], required: true },
                  { key: "is_active", header: "Actif", type: "boolean", required: true },
                  { key: "speciality", header: "Spécialité", type: "text" },
                  { key: "department_id", header: "ID Département", type: "number" }
                ]}
                createFn={(data) => api.employees.create(data as any)}
              />

              <ExcelImporter 
                entityName="Années"
                icon="📅"
                columns={[
                  { key: "value", header: "Année", type: "number", required: true }
                ]}
                createFn={(data) => api.years.create(data as any)}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DataImport;

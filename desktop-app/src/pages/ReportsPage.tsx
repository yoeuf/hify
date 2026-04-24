import React from "react";
import { FileText, Download, Filter, Search, FileBarChart, ArrowUpRight } from "lucide-react";
import { T, serif, sans, mono } from "../lib/tokens";

const ReportsPage: React.FC = () => {
  return (
    <div style={{ paddingBottom: 100 }}>
      {/* Header */}
      <div style={{ marginBottom: 48 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: sans, fontSize: 10, fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', color: T.muted }}>
            Hify · Intelligence
          </span>
          <div style={{ height: 1, width: 20, background: T.border }} />
          <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: T.primary, display: 'flex', alignItems: 'center', gap: 4 }}>
            <FileBarChart size={12} /> Data Analytics
          </span>
        </div>
        <h1 style={{ fontFamily: serif, fontSize: 72, lineHeight: 0.95, letterSpacing: "-0.02em", margin: "0", fontWeight: 400, color: T.ink }}>
          Centre de <span style={{ fontStyle: "italic", color: T.primary }}>Rapports</span>
        </h1>
        <p style={{ color: T.ink2, fontSize: 18, marginTop: 16, maxWidth: 600, lineHeight: 1.6 }}>
          Générez des rapports détaillés sur le personnel, les formations et l'utilisation du budget. 
          Exportez vos données en formats professionnels pour vos audits et réunions.
        </p>
      </div>

      {/* Grid of Report Types */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
        <ReportCard 
          title="Bilan Annuel Formation" 
          description="Rapport complet sur les formations réalisées, les coûts associés et le taux de satisfaction par sous-direction."
          icon={<FileText size={24} />}
        />
        <ReportCard 
          title="État Civil & RH" 
          description="Extraction des données du personnel incluant les grades, spécialités et dates d'entrée pour la gestion administrative."
          icon={<Filter size={24} />}
        />
        <ReportCard 
          title="Suivi Budgétaire" 
          description="Analyse des écarts entre le budget prévisionnel et les dépenses réelles engagées par exercice."
          icon={<Download size={24} />}
        />
        <ReportCard 
          title="Rapport ATE" 
          description="Statistiques sur les modules ATE, les enseignants externes et les vacations payées."
          icon={<Search size={24} />}
        />
      </div>

      {/* Placeholder for Recent Exports */}
      <div style={{ marginTop: 64 }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, marginBottom: 24, fontStyle: 'italic' }}>Exports récents</h2>
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, padding: 40, textAlign: 'center' }}>
          <div style={{ color: T.muted, marginBottom: 12 }}><Download size={32} /></div>
          <p style={{ color: T.ink2, fontSize: 15, margin: 0 }}>Aucun export généré récemment.</p>
        </div>
      </div>
    </div>
  );
};

const ReportCard: React.FC<{ title: string; description: string; icon: React.ReactNode }> = ({ title, description, icon }) => (
  <div style={{
    background: T.surface,
    border: `1px solid ${T.border}`,
    borderRadius: 24,
    padding: 32,
    cursor: 'pointer',
    transition: 'all 200ms ease',
    display: 'flex',
    flexDirection: 'column',
    gap: 20
  }}
  onMouseEnter={(e) => {
    e.currentTarget.style.borderColor = T.primary;
    e.currentTarget.style.transform = 'translateY(-4px)';
    e.currentTarget.style.boxShadow = '0 12px 32px rgba(24,22,15,0.06)';
  }}
  onMouseLeave={(e) => {
    e.currentTarget.style.borderColor = T.border;
    e.currentTarget.style.transform = 'none';
    e.currentTarget.style.boxShadow = 'none';
  }}
  >
    <div style={{ 
      width: 56, 
      height: 56, 
      borderRadius: 16, 
      background: 'oklch(0.95 0.02 35)', 
      color: T.primary,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      {icon}
    </div>
    <div>
      <h3 style={{ fontFamily: serif, fontSize: 24, marginBottom: 8, color: T.ink }}>{title}</h3>
      <p style={{ color: T.ink2, fontSize: 14, lineHeight: 1.6, margin: 0 }}>{description}</p>
    </div>
    <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, color: T.primary, fontWeight: 600, fontSize: 13 }}>
      Générer le rapport <ArrowUpRight size={16} />
    </div>
  </div>
);

export default ReportsPage;

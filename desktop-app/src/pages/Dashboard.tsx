import React from "react";
import { useNavigate } from "react-router-dom";
import { 
  Database, 
  Users, 
  GraduationCap, 
  TrendingUp, 
  FileSpreadsheet,
  Plus
} from "lucide-react";
import { Card, Button } from "@hify/ui";

const T = {
  bg: "var(--background)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
  surface: "var(--surface)",
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}

const StatCard = ({ label, value, icon: Icon, color }: StatCardProps) => (
  <Card style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
    <div style={{ width: 48, height: 48, borderRadius: 12, background: `${color}15`, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={24} />
    </div>
    <div>
      <div style={{ fontSize: 13, color: T.muted, fontWeight: 500, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: T.ink }}>{value}</div>
    </div>
  </Card>
);

const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ padding: 48, margin: "-32px -36px", background: T.bg, minHeight: "calc(100vh - 64px)" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontFamily: "Instrument Serif", fontSize: 52, fontWeight: 400, margin: "0 0 12px" }}>
            Tableau de <span style={{ fontStyle: "italic", color: T.primary }}>bord</span>
          </h1>
          <p style={{ color: T.ink2, fontSize: 16 }}>Bienvenue sur Hify Admin. Gérez vos formations et personnels.</p>
        </div>

        {/* Quick Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, marginBottom: 48 }}>
          <StatCard label="Employés" value="248" icon={Users} color="#3b82f6" />
          <StatCard label="Formations" value="56" icon={GraduationCap} color="#8b5cf6" />
          <StatCard label="Budget Consommé" value="72%" icon={TrendingUp} color="#10b981" />
          <StatCard label="Alertes" value="3" icon={Database} color="#f59e0b" />
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 32 }}>
          <section>
            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20 }}>Actions Rapides</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Button 
                variant="primary" 
                fullWidth 
                leftIcon={<Plus size={18} />}
                onClick={() => navigate("/formation-assignment")}
              >
                Nouvelle Affectation
              </Button>
              <Button 
                variant="secondary" 
                fullWidth 
                leftIcon={<FileSpreadsheet size={18} />}
                onClick={() => navigate("/import")}
              >
                Importer des Données Excel
              </Button>
            </div>
          </section>

          <section>
            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20 }}>Activité Récente</h2>
            <Card style={{ padding: 0 }}>
              <div style={{ padding: 20, textAlign: 'center', color: T.muted, fontSize: 14 }}>
                Aucune activité récente à afficher.
              </div>
            </Card>
          </section>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;

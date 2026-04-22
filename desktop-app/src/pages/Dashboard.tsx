import React from "react";
import { 
  Users, 
  GraduationCap, 
  Building2, 
  TrendingUp,
  Search,
  Plus
} from "lucide-react";
import { 
  KPICard, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent,
  Button,
  AdvancedSearch,
  Badge
} from "@hify/ui";

const Dashboard: React.FC = () => {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-black tracking-tight text-[var(--text-primary)]">
            Tableau de Bord
          </h1>
          <p className="text-[var(--text-muted)] font-medium mt-1">
            Bienvenue sur votre espace de gestion Hify.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" leftIcon={<Search size={18} />}>
            Recherche Rapide
          </Button>
          <Button leftIcon={<Plus size={18} />}>
            Nouvelle Action
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard 
          title="Personnel Total"
          value="1,284"
          icon={Users}
          trend={12}
          color="#E4241C"
        />
        <KPICard 
          title="Formations Actives"
          value="42"
          icon={GraduationCap}
          trend={8}
          color="#3b82f6"
        />
        <KPICard 
          title="Départements"
          value="12"
          icon={Building2}
          trend={0}
          color="#10b981"
        />
        <KPICard 
          title="Taux de Complétion"
          value="84%"
          icon={TrendingUp}
          trend={-2}
          color="#f59e0b"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Section */}
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Activités Récentes</CardTitle>
                <p className="text-sm text-[var(--text-muted)] mt-1">Dernières mises à jour du système</p>
              </div>
              <Badge variant="primary">Temps Réel</Badge>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] group hover:border-[var(--primary)]/30 transition-all">
                    <div className="w-10 h-10 rounded-full bg-[var(--background)] flex items-center justify-center border border-[var(--border)] shrink-0">
                      <Plus size={16} className="text-[var(--primary)]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)]">Nouvel agent ajouté</p>
                      <p className="text-xs text-[var(--text-muted)]">Un nouvel agent a été affecté au département Technique.</p>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] opacity-50">
                      Il y a 2h
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Section */}
        <div className="space-y-8">
          <Card className="bg-[var(--primary)] text-white border-none overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl" />
            <CardHeader>
              <CardTitle className="text-white">Quick Search</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-white/80">Retrouvez rapidement un agent ou une formation dans la base de données.</p>
                <AdvancedSearch 
                  placeholder="Rechercher..." 
                  onSearch={(q) => console.log(q)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Statut Système</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-[var(--text-muted)]">Base de données</span>
                <Badge variant="success">Connecté</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-[var(--text-muted)]">Services API</span>
                <Badge variant="success">En ligne</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-[var(--text-muted)]">Dernière Sync</span>
                <span className="text-xs font-bold text-[var(--text-primary)]">Il y a 5 min</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

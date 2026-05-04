type HomeTranslation = {
  title: `${string}{name}${string}`;
  subtitle: string;
  cta: string;
  
  // Navigation Hub
  signOut: string;
  dashboard: string;
  units: string;
  organizationalUnits: string;
  ate: string;
  analysisTools: string;
  realisations: string;
  performanceTracking: string;
  formation: string;
  trainingPrograms: string;
  allUnits: string;
  scrollHint: string;
};

export const HOME_EN: HomeTranslation = {
  title: "Welcome {name}!",
  subtitle: "A minimal and powerful translation engine.",
  cta: "Get Started",

  signOut: "Sign Out",
  dashboard: "Dashboard",
  units: "Departments",
  organizationalUnits: "Organizational Units",
  ate: "ATE",
  analysisTools: "Analysis & Tools",
  realisations: "Réalisations",
  performanceTracking: "Performance Tracking",
  formation: "Formation",
  trainingPrograms: "Training Programs",
  allUnits: "All Units",
  scrollHint: "Scroll or Space to navigate",
};

export const HOME_FR: HomeTranslation = {
  title: "Bienvenue {name}!",
  subtitle: "Un moteur de traduction minimal et puissant.",
  cta: "Commencer",

  signOut: "Déconnexion",
  dashboard: "Tableau de bord",
  units: "Départements",
  organizationalUnits: "Unités Organisationnelles",
  ate: "ATE",
  analysisTools: "Analyse & Outils",
  realisations: "Réalisations",
  performanceTracking: "Suivi de Performance",
  formation: "Formation",
  trainingPrograms: "Programmes de Formation",
  allUnits: "Toutes les Unités",
  scrollHint: "Défiler ou Espace pour naviguer",
};
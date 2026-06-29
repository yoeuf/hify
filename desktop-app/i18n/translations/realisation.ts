export type RealisationTranslation = {
  title: string;
  titleAccent: string;
  titleAccents: {
    mois: string;
    trimestre: string;
    semestre: string;
    annee: string;
    custom: string;
  };
  loading: string;
  type: string;
  from: string;
  to: string;
  estimated: string;
  realized: string;
  variance: string;
  budgetNotSet: string;
  internal: string;
  external: string;
  unplanned: string;
  zeroDa: string;
  formationsCount: string;
  estShort: string;
  realShort: string;
  emptyPeriod: string;
  statFormations: string;
  statBudgetEstimated: string;
  statBudgetRealized: string;
  statGlobalVariance: string;
  costStage: string;
  costMission: string;
  costLodging: string;
  costTraining: string;
  budgetConform: string;
  budgetUnder: string;
  budgetOver: string;
  periods: {
    month: string;
    quarter: string;
    semester: string;
    fullYear: string;
    custom: string;
  };
  categories: {
    all: string;
    specific: string;
    common: string;
  };
  months: {
    jan: string; feb: string; mar: string; apr: string; may: string; jun: string;
    jul: string; aug: string; sep: string; oct: string; nov: string; dec: string;
  };
  quarters: {
    q1: string; q1Range: string;
    q2: string; q2Range: string;
    q3: string; q3Range: string;
    q4: string; q4Range: string;
  };
  semesters: {
    s1: string; s1Range: string;
    s2: string; s2Range: string;
  };
};

export const REALISATION_EN: RealisationTranslation = {
  title: "Realisation",
  titleAccent: "Monthly",
  titleAccents: {
    mois: "Monthly",
    trimestre: "Quarterly",
    semestre: "Half-yearly",
    annee: "Annual",
    custom: "Custom",
  },
  loading: "Loading data…",
  type: "Type",
  from: "From",
  to: "To",
  estimated: "Estimated",
  realized: "Realized",
  variance: "Variance",
  budgetNotSet: "Budget not entered",
  internal: "Internal",
  external: "External",
  unplanned: "Unplanned",
  zeroDa: "0 DA",
  formationsCount: "{count} trainings",
  estShort: "Est.",
  realShort: "Real.",
  emptyPeriod: "No trainings completed for this period.",
  statFormations: "Completed trainings",
  statBudgetEstimated: "Total notified budget",
  statBudgetRealized: "Total realized budget",
  statGlobalVariance: "Global variance",
  costStage: "Internship fees",
  costMission: "Mission fees",
  costLodging: "Lodging & meals",
  costTraining: "Training fees",
  budgetConform: "On target",
  budgetUnder: "Well below",
  budgetOver: "Over budget",
  periods: {
    month: "Month",
    quarter: "Quarter",
    semester: "Semester",
    fullYear: "Full year",
    custom: "Period",
  },
  categories: {
    all: "All",
    specific: "Specific",
    common: "Common",
  },
  months: {
    jan: "January", feb: "February", mar: "March", apr: "April",
    may: "May", jun: "June", jul: "July", aug: "August",
    sep: "September", oct: "October", nov: "November", dec: "December",
  },
  quarters: {
    q1: "Q1", q1Range: "Jan – Mar",
    q2: "Q2", q2Range: "Apr – Jun",
    q3: "Q3", q3Range: "Jul – Sep",
    q4: "Q4", q4Range: "Oct – Dec",
  },
  semesters: {
    s1: "H1", s1Range: "Jan – Jun",
    s2: "H2", s2Range: "Jul – Dec",
  },
};

export const REALISATION_FR: RealisationTranslation = {
  title: "Réalisation",
  titleAccent: "Mensuelle",
  titleAccents: {
    mois: "Mensuelle",
    trimestre: "Trimestrielle",
    semestre: "Semestrielle",
    annee: "Annuelle",
    custom: "Personnalisée",
  },
  loading: "Chargement des données…",
  type: "Type",
  from: "De",
  to: "À",
  estimated: "Estimé",
  realized: "Réalisé",
  variance: "Écart",
  budgetNotSet: "Budget non saisi",
  internal: "Interne",
  external: "Externe",
  unplanned: "Non planifié",
  zeroDa: "0 DA",
  formationsCount: "{count} formations",
  estShort: "Est.",
  realShort: "Réal.",
  emptyPeriod: "Aucune formation réalisée pour cette période.",
  statFormations: "Formations réalisées",
  statBudgetEstimated: "Budget notifié total",
  statBudgetRealized: "Budget réalisé total",
  statGlobalVariance: "Écart global",
  costStage: "Frais de stage",
  costMission: "Frais de mission",
  costLodging: "Hébergement & rest.",
  costTraining: "Frais de formation",
  budgetConform: "Conforme",
  budgetUnder: "Bien en dessous",
  budgetOver: "Dépassement",
  periods: {
    month: "Mois",
    quarter: "Trimestre",
    semester: "Semestre",
    fullYear: "Année entière",
    custom: "Période",
  },
  categories: {
    all: "Toutes",
    specific: "Spécifique",
    common: "Commune",
  },
  months: {
    jan: "Janvier", feb: "Février", mar: "Mars", apr: "Avril",
    may: "Mai", jun: "Juin", jul: "Juillet", aug: "Août",
    sep: "Septembre", oct: "Octobre", nov: "Novembre", dec: "Décembre",
  },
  quarters: {
    q1: "1er Trimestre", q1Range: "Jan – Mar",
    q2: "2ème Trimestre", q2Range: "Avr – Jun",
    q3: "3ème Trimestre", q3Range: "Jul – Sep",
    q4: "4ème Trimestre", q4Range: "Oct – Déc",
  },
  semesters: {
    s1: "1er Semestre", s1Range: "Jan – Jun",
    s2: "2ème Semestre", s2Range: "Jul – Déc",
  },
};

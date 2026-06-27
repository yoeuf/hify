type DashboardTranslation = {
  // Dashboard header
  titleMain: string;
  titleAccent: string;
  activeYear: string;
  boardOf: string;
  lastUpdated: string;
  noFiscalYear: string;
  importHint: string;
  createYearTitle: string;
  createYearBadge: string;
  createYearConfirm: string;
  createYearAction: string;
  createYearCancel: string;
  createYearSuccess: string;
  createYearError: string;

  // QuickAccessSection
  quickAccessTitle: string;
  quickAccessSubtitle: string;
  quickDepartments: string;
  quickEmployees: string;
  quickFormation: string;
  quickRealisation: string;
  quickReports: string;
  quickAte: string;
  quickSettings: string;

  // TrainingSection
  trainingTitle: string;
  trainingSubtitle: string;
  trainingAssigned: string;
  trainingCompleted: string;
  trainingUnique: string;
  trainingRate: string;
  trainingDone: string;
  trainingPlanned: string;
  statusPlanned: string;
  statusOngoing: string;
  statusCompleted: string;
  trainingNotifications: string;

  // RecurringSection
  recurringTitle: string;
  recurringSubtitle: string;
  recurringExpired: string;
  recurringSoon: string;
  recurringPrograms: string;
  recurringValid: string;
  recurringExpiringSoon: string;
  recurringExpiredCount: string;
  recurringNoItems: string;
  recurringModule: string;
  recurringModules: string;
  recurringEmployee: string;
  recurringEmployees: string;
  recurringHabilitation: string;
  recurringHabilitations: string;
  recurringExpiredLabel: string;
  recurringExpiringLabel: string;
  recurringMoreEmployees: string;

  // SessionsSection
  sessionsTitle: string;
  sessionsSubtitle: string;
  sessionsNone: string;
  sessionsNoneHint: string;
  sessionsSession: string;
  sessionScheduled: string;
  sessionCompleted: string;
  sessionCancelled: string;
  monthJan: string;
  monthFeb: string;
  monthMar: string;
  monthApr: string;
  monthMay: string;
  monthJun: string;
  monthJul: string;
  monthAug: string;
  monthSep: string;
  monthOct: string;
  monthNov: string;
  monthDec: string;

  // PeopleSection
  peopleTitle: string;
  peopleSubtitlePrefix: string;
  peopleSubtitleSuffix: string;
  peopleNewIn: string;
  peopleNoNew: string;
  peopleWebAccess: string;
  peopleNoWebUser: string;
  gradeExecutive: string;
  gradeSupervisor: string;
  gradeWorker: string;

  // PastYearSections
  reallocationThisYear: string;
  participantResults: string;
  noResultsThisYear: string;
  outcomeCompleted: string;
  outcomeAbsent: string;
  outcomePartial: string;
  topTrainings: string;
  participantSingular: string;
  participantPlural: string;
  deptPerformanceTitle: string;
  deptPerformanceSubtitle: string;
  budgetRecapTitle: string;
  budgetRecapSubtitle: string;
  budgetPlanned: string;
  budgetRealized: string;
  utilizationRate: string;
  noRealizedBudget: string;
  breakdown: string;
  directTrainings: string;
  reallocationsReceived: string;
  circleDone: string;
};

export const DASHBOARD_EN: DashboardTranslation = {
  titleMain: "Overview",
  titleAccent: "Dashboard",
  activeYear: "Active Year",
  boardOf: "Dashboard for fiscal year",
  lastUpdated: "Last updated",
  noFiscalYear: "No fiscal year",
  importHint: "Import a training plan to create a fiscal year.",
  createYearTitle: "Create fiscal year",
  createYearBadge: "New year",
  createYearConfirm: "Create fiscal year {year}? A new empty year will be added.",
  createYearAction: "Create {year}",
  createYearCancel: "Cancel",
  createYearSuccess: "Fiscal year {year} created",
  createYearError: "Could not create the fiscal year",

  quickAccessTitle: "Quick access",
  quickAccessSubtitle: "Jump to any section of the app",
  quickDepartments: "Departments",
  quickEmployees: "Employees",
  quickFormation: "Training Plan",
  quickRealisation: "Realisation",
  quickReports: "Reports",
  quickAte: "ATE",
  quickSettings: "Settings",

  trainingTitle: "Trainings",
  trainingSubtitle: "Annual training plan",
  trainingAssigned: "Assigned actions",
  trainingCompleted: "Completed",
  trainingUnique: "Unique trainings",
  trainingRate: "Completion rate",
  trainingDone: "completed",
  trainingPlanned: "planned",
  statusPlanned: "Planned",
  statusOngoing: "Ongoing",
  statusCompleted: "Completed",
  trainingNotifications: "Active & Ongoing",

  recurringTitle: "ATE Programs",
  recurringSubtitle: "Recurring qualification tracking",
  recurringExpired: "Expired",
  recurringSoon: "< 6 months",
  recurringPrograms: "ATE Programs",
  recurringValid: "Valid qualifications",
  recurringExpiringSoon: "Expiring < 6 months",
  recurringExpiredCount: "Expired qualifications",
  recurringNoItems: "No items in this category",
  recurringModule: "module",
  recurringModules: "modules",
  recurringEmployee: "employee",
  recurringEmployees: "employees",
  recurringHabilitation: "qualification",
  recurringHabilitations: "qualifications",
  recurringExpiredLabel: "expired",
  recurringExpiringLabel: "expiring soon",
  recurringMoreEmployees: "more employees",

  sessionsTitle: "Scheduled Sessions",
  sessionsSubtitle: "Upcoming sessions, closest first",
  sessionsNone: "No scheduled sessions",
  sessionsNoneHint: "Scheduled sessions will appear here once created.",
  sessionsSession: "Session",
  sessionScheduled: "Scheduled",
  sessionCompleted: "Completed",
  sessionCancelled: "Cancelled",
  monthJan: "Jan", monthFeb: "Feb", monthMar: "Mar", monthApr: "Apr",
  monthMay: "May", monthJun: "Jun", monthJul: "Jul", monthAug: "Aug",
  monthSep: "Sep", monthOct: "Oct", monthNov: "Nov", monthDec: "Dec",

  peopleTitle: "Personnel",
  peopleSubtitlePrefix: "New arrivals",
  peopleSubtitleSuffix: "& web access",
  peopleNewIn: "new employees in",
  peopleNoNew: "No new employees this year",
  peopleWebAccess: "Recent web access",
  peopleNoWebUser: "No web users",
  gradeExecutive: "Executive",
  gradeSupervisor: "Supervisor",
  gradeWorker: "Worker",

  reallocationThisYear: "{count} reallocation(s) this year",
  participantResults: "Participant results · {count} records",
  noResultsThisYear: "No results recorded for this year",
  outcomeCompleted: "Completed",
  outcomeAbsent: "Absent",
  outcomePartial: "Partial",
  topTrainings: "Most attended trainings",
  participantSingular: "participant",
  participantPlural: "participants",
  deptPerformanceTitle: "Department performance",
  deptPerformanceSubtitle: "Departments ranked by completion rate",
  budgetRecapTitle: "Budget summary",
  budgetRecapSubtitle: "Allocated and realized budget for the year",
  budgetPlanned: "Planned budget",
  budgetRealized: "Realized budget",
  utilizationRate: "Utilization rate",
  noRealizedBudget: "No realized budget recorded",
  breakdown: "Breakdown",
  directTrainings: "Direct trainings",
  reallocationsReceived: "Reallocations received",
  circleDone: "done",
};

export const DASHBOARD_FR: DashboardTranslation = {
  titleMain: "Vue",
  titleAccent: "d'ensemble",
  activeYear: "Année Active",
  boardOf: "Tableau de bord de l'exercice",
  lastUpdated: "Dernière mise à jour",
  noFiscalYear: "Aucun exercice fiscal",
  importHint: "Importez un plan de formation pour créer un exercice.",
  createYearTitle: "Créer un exercice",
  createYearBadge: "Nouvel exercice",
  createYearConfirm: "Créer l'exercice {year} ? Une nouvelle année vide sera ajoutée.",
  createYearAction: "Créer {year}",
  createYearCancel: "Annuler",
  createYearSuccess: "Exercice {year} créé",
  createYearError: "Impossible de créer l'exercice",

  quickAccessTitle: "Accès rapide",
  quickAccessSubtitle: "Accédez directement à chaque section",
  quickDepartments: "Départements",
  quickEmployees: "Employés",
  quickFormation: "Plan de formation",
  quickRealisation: "Réalisation",
  quickReports: "Rapports",
  quickAte: "ATE",
  quickSettings: "Paramètres",

  trainingTitle: "Formations",
  trainingSubtitle: "Plan de formation annuel",
  trainingAssigned: "Actions assignées",
  trainingCompleted: "Réalisées",
  trainingUnique: "Formations uniques",
  trainingRate: "Taux de réalisation",
  trainingDone: "réalisées",
  trainingPlanned: "planifiées",
  statusPlanned: "Planifié",
  statusOngoing: "En cours",
  statusCompleted: "Réalisé",
  trainingNotifications: "Actif & En cours",

  recurringTitle: "Programmes ATE",
  recurringSubtitle: "Suivi des habilitations récurrentes",
  recurringExpired: "Expirés",
  recurringSoon: "< 6 mois",
  recurringPrograms: "Programmes ATE",
  recurringValid: "Habilitations valides",
  recurringExpiringSoon: "Expirent < 6 mois",
  recurringExpiredCount: "Habilitations expirées",
  recurringNoItems: "Aucun élément dans cette catégorie",
  recurringModule: "module",
  recurringModules: "modules",
  recurringEmployee: "employé",
  recurringEmployees: "employés",
  recurringHabilitation: "habilitation",
  recurringHabilitations: "habilitations",
  recurringExpiredLabel: "expirées",
  recurringExpiringLabel: "expirant bientôt",
  recurringMoreEmployees: "autres employés",

  sessionsTitle: "Séances planifiées",
  sessionsSubtitle: "Prochaines sessions, les plus proches en premier",
  sessionsNone: "Aucune séance planifiée",
  sessionsNoneHint: "Les séances programmées apparaîtront ici une fois créées.",
  sessionsSession: "Séance",
  sessionScheduled: "Planifiée",
  sessionCompleted: "Complétée",
  sessionCancelled: "Annulée",
  monthJan: "Jan", monthFeb: "Fév", monthMar: "Mar", monthApr: "Avr",
  monthMay: "Mai", monthJun: "Jun", monthJul: "Jul", monthAug: "Aoû",
  monthSep: "Sep", monthOct: "Oct", monthNov: "Nov", monthDec: "Déc",

  peopleTitle: "Personnel",
  peopleSubtitlePrefix: "Nouveaux arrivants",
  peopleSubtitleSuffix: "& accès web",
  peopleNewIn: "nouveaux employés en",
  peopleNoNew: "Aucun nouvel employé cette année",
  peopleWebAccess: "Derniers accès web",
  peopleNoWebUser: "Aucun utilisateur web",
  gradeExecutive: "Cadre",
  gradeSupervisor: "Maîtrise",
  gradeWorker: "Exécution",

  reallocationThisYear: "{count} réaffectation(s) cette année",
  participantResults: "Résultats des participants · {count} enregistrements",
  noResultsThisYear: "Aucun résultat enregistré pour cette année",
  outcomeCompleted: "Complétés",
  outcomeAbsent: "Absents",
  outcomePartial: "Partiels",
  topTrainings: "Formations les plus suivies",
  participantSingular: "participant",
  participantPlural: "participants",
  deptPerformanceTitle: "Performance par direction",
  deptPerformanceSubtitle: "Classement des directions par taux de réalisation",
  budgetRecapTitle: "Récapitulatif budgétaire",
  budgetRecapSubtitle: "Budget alloué et réalisé pour l'année",
  budgetPlanned: "Budget planifié",
  budgetRealized: "Budget réalisé",
  utilizationRate: "Taux d'utilisation",
  noRealizedBudget: "Aucun budget réalisé enregistré",
  breakdown: "Répartition",
  directTrainings: "Formations directes",
  reallocationsReceived: "Réaffectations reçues",
  circleDone: "done",
};

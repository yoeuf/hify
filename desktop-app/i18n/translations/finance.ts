export const FINANCE_EN = {
  title: "Budget",
  overview: "overview",
  budgetAnalytics: "Budget Analytics",
  
  // Stats
  stats: {
    instances: "Instances",
    quotas: "Quotas",
    assigned: "Assigned",
    year: "Year",
    budgetUtilization: "Budget Utilization",
    globalCapacity: "Global Capacity",
    consolidationProgress: "Consolidation Progress",
    departmentalQuotas: "Departmental Quotas"
  },

  // Actions
  actions: {
    consolidating: "Consolidating Budget...",
    searchCampaign: "Search for a specific training campaign...",
    all: "All",
    common: "Common",
    specific: "Spec.",
    internal: "Int.",
    external: "Ext.",
    initializeFirstInstance: "Initialize First Instance",
    decommissionInstance: "Decommission Instance",
    archiveInstance: "Archive Instance",
    purgeRecords: "Purge Records",
    removeDepartment: "Remove Department",
    remove: "Remove",
    assign: "Assign",
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    processing: "Processing...",
    newCatalog: "New Catalog",
    assignment: "Assignment",
    nextConfigureBudgets: "Next: Configure Budgets",
    nextDepartment: "Next Department",
    completed: "Completed",
    discard: "Discard",
    registerTraining: "Register Training",
    skip: "Skip",
    confirmBudget: "Confirm Budget",
    saveState: "Save State",
    deselectAll: "Deselect All"
  },

  // Categories & Types
  categories: {
    common: "Common",
    specific: "Specific",
    internal: "Internal",
    external: "External"
  },

  // Messages
  messages: {
    noRecords: "No active records matching filters",
    emptyCanvas: "Your budget canvas is empty",
    adjustSearch: "Adjust your search parameters or initialize a new training fiscal year to start planning.",
    archiveWarning: "Caution: You are about to archive the entire training campaign « {title} ». This will permanently dissociate all department assignments.",
    removeDeptWarning: "This will cancel the training assignment for the selected department and reset its allocated quota.",
    budgetNotSet: "Budget non saisi",
    chooseTraining: "Choose a training...",
    internalReserve: "Funds from internal reserve",
    projectedCostDzd: "Projected cost in DZD",
    financeTeamDetails: "Provide additional details for the finance team...",
    trainingTitleExample: "e.g. Strategic Asset Management 2026",
    locationExample: "e.g. Algiers HQ · Flight Operations Center",
    noEmployeesForGrade: "No active employees found for this grade.",
    assignmentLocked: "Assignment completed — attendee list is locked"
  },

  // Statuses
  status: {
    pending: "Pending",
    approved: "Approved",
    completed: "Completed",
    rejected: "Rejected",
    urgent: "Urgent",
    cancelled: "Cancelled"
  },

  // Grades
  grades: {
    cadre: "Executive",
    maitrise: "Mastery",
    execution: "Staff"
  },

  // Labels
  labels: {
    trainingCampaignAnalysis: "Training Campaign Analysis",
    financialPlanning: "Financial Planning",
    stepOf: "Step {step} of {total}",
    selectTrainingReference: "Select Training Reference",
    targetFiscalYear: "Target Fiscal Year",
    affectedSubDepartments: "Affected Sub-Departments",
    trainingDuration: "Training Duration",
    daysPerSession: "Number of days per session",
    reallocated: "Reallocated",
    estimatedBudgetOverride: "Estimated Budget Override",
    internalNotes: "Internal Notes / Context",
    trainingCampaignTitle: "Training Campaign Title",
    categoryTier: "Category Tier",
    operationalFormat: "Operational Format",
    tacticalLocation: "Tactical Location (Optional)",
    realizedBudget: "Realized Budget",
    totalCumulative: "Total Cumulative",
    assignments: "Assignments",
    allGrades: "All Grades",
    depts: "Dept",
    depts_plural: "Depts",
    budgetDistribution: "Budget Distribution",
    assigned_plural: "assigned",
    directions: "Direction",
    directions_plural: "Directions",
    days: "Day",
    days_plural: "Days",
    assignedOfQuota: "{assigned} / {total}",
    da: "DA",
    quotaByGrade: "Quota by Grade",
    costBreakdown: "Cost Breakdown (Optional)",
    coutStage: "Stage Cost",
    fraisMission: "Mission Fees",
    fraisHebtRest: "Lodging & Meals",
    fraisFormation: "Training Fees"
  }
};

export const FINANCE_FR = {
  title: "Budget",
  overview: "vue d'ensemble",
  budgetAnalytics: "Analyse Budgétaire",

  // Stats
  stats: {
    instances: "Instances",
    quotas: "Quotas",
    assigned: "Assignés",
    year: "Année",
    budgetUtilization: "Utilisation du Budget",
    globalCapacity: "Capacité Globale",
    consolidationProgress: "Progression de la Consolidation",
    departmentalQuotas: "Quotas par Département"
  },

  // Actions
  actions: {
    consolidating: "Consolidation du Budget...",
    searchCampaign: "Rechercher une campagne de formation spécifique...",
    all: "Tous",
    common: "Communs",
    specific: "Spéc.",
    internal: "Int.",
    external: "Ext.",
    initializeFirstInstance: "Initialiser la première instance",
    decommissionInstance: "Déclasser l'instance",
    archiveInstance: "Archiver l'instance",
    purgeRecords: "Purger les enregistrements",
    removeDepartment: "Retirer le département",
    remove: "Retirer",
    assign: "Assigner",
    edit: "Modifier",
    save: "Sauvegarder",
    cancel: "Annuler",
    processing: "Traitement...",
    newCatalog: "Nouveau Catalogue",
    assignment: "Affectation",
    nextConfigureBudgets: "Suivant : Configurer les Budgets",
    nextDepartment: "Département Suivant",
    completed: "Terminé",
    discard: "Abandonner",
    registerTraining: "Enregistrer la Formation",
    skip: "Passer",
    confirmBudget: "Confirmer le budget",
    saveState: "Sauvegarder l'état",
    deselectAll: "Tout désélectionner"
  },

  // Categories & Types
  categories: {
    common: "Commun",
    specific: "Spécifique",
    internal: "Interne",
    external: "Externe"
  },

  // Messages
  messages: {
    noRecords: "Aucun enregistrement correspondant aux filtres",
    emptyCanvas: "Votre canevas budgétaire est vide",
    adjustSearch: "Ajustez vos paramètres de recherche ou initialisez un nouvel exercice de formation pour commencer la planification.",
    archiveWarning: "Attention : Vous êtes sur le point d'archiver l'intégralité de la campagne de formation « {title} ». Cela dissociera définitivement toutes les affectations de département.",
    removeDeptWarning: "Cela annulera l'affectation de formation pour le département sélectionné et réinitialisera son quota alloué.",
    budgetNotSet: "Budget non saisi",
    chooseTraining: "Choisir une formation...",
    internalReserve: "Fonds de la réserve interne",
    projectedCostDzd: "Coût projeté en DZD",
    financeTeamDetails: "Fournir des détails supplémentaires pour l'équipe financière...",
    trainingTitleExample: "ex. Gestion Stratégique des Actifs 2026",
    locationExample: "ex. Siège Alger · Centre des Opérations Aériennes",
    noEmployeesForGrade: "Aucun employé actif trouvé pour ce grade.",
    assignmentLocked: "Affectation terminée — la liste des participants est verrouillée"
  },

  // Statuses
  status: {
    pending: "En attente",
    approved: "Approuvé",
    completed: "Terminé",
    rejected: "Rejeté",
    urgent: "Urgent",
    cancelled: "Annulé"
  },

  // Grades
  grades: {
    cadre: "Cadre",
    maitrise: "Maîtrise",
    execution: "Exécution"
  },

  // Labels
  labels: {
    trainingCampaignAnalysis: "Analyse de la Campagne de Formation",
    financialPlanning: "Planification Financière",
    stepOf: "Étape {step} sur {total}",
    selectTrainingReference: "Sélectionner la Référence de Formation",
    targetFiscalYear: "Année Fiscale Cible",
    affectedSubDepartments: "Sous-Départements Affectés",
    trainingDuration: "Durée de la Formation",
    daysPerSession: "Nombre de jours par session",
    reallocated: "Réalloué",
    estimatedBudgetOverride: "Ajustement Budgétaire Estimé",
    internalNotes: "Notes Internes / Contexte",
    trainingCampaignTitle: "Titre de la Campagne de Formation",
    categoryTier: "Niveau de Catégorie",
    operationalFormat: "Format Opérationnel",
    tacticalLocation: "Emplacement Tactique (Optionnel)",
    realizedBudget: "Budget Réalisé",
    totalCumulative: "Total Cumulé",
    assignments: "Affectations",
    allGrades: "Tous les Grades",
    depts: "Dép.",
    depts_plural: "Dépts",
    budgetDistribution: "Distribution du Budget",
    assigned_plural: "affectés",
    directions: "Direction",
    directions_plural: "Directions",
    days: "Jour",
    days_plural: "Jours",
    assignedOfQuota: "{assigned} / {total}",
    da: "DA",
    quotaByGrade: "Quotas par Grade",
    costBreakdown: "Détail des Coûts (Optionnel)",
    coutStage: "Coût de Stage",
    fraisMission: "Frais de Mission",
    fraisHebtRest: "Hébergement & Restauration",
    fraisFormation: "Frais de Formation"
  }
};

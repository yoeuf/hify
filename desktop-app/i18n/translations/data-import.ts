export type dataImportTranslation = {
  dataImport: string;
  importation: string;
  configuration: string;
  columnMapping: string;
  reset: string;
  internalField: string;
  excelColumn: string;
  enterColumnPlaceholder: string;
  backToConfig: string;
  preview: string;
  notDefined: string;
  validateMapping: string;
  invalidMapping: string;
  menu: string;
  toastMappingReset: string;
  toastMappingResetDesc: string;
  formationPlan: string;
  formationPlanDesc: string;
  personnel: string;
  personnelDesc: string;
  teachers: string;
  teachersDesc: string;
  recurringPrograms: string;
  recurringProgramsDesc: string;
  loadingAccounts: string;
  noAccountFound: string;
  adjustSearch: string;
  // Importers
  importPersonnel: string;
  importFormation: string;
  importTeachers: string;
  importRecurring: string;
  updateDatabaseDesc: string;
  updatePlanDesc: string;
  dragDropFile: string;
  clickOrDrag: string;
  fileSupportDesc: string;
  planSupportDesc: string;
  noDataDetected: string;
  fileReadError: string;
  criticalError: string;
  importingLabel: string;
  importingTitle: string;
  fileCount: string;
  importComplete: string;
  addedCount: string;
  updatedCount: string;
  skippedCount: string;
  reused: string;
  assignments: string;
  errorsCount: string;
  errors: string;
  created: string;
  updated: string;
  importAnotherFile: string;
  finish: string;
  cancel: string;
  startImport: string;
  totalRows: string;
  validRows: string;
  detectedErrors: string;
  othersRows: string;
  parsing: string;
  addMoreFiles: string;
  importFile: string;
  importFiles: string;
  filesProcessed: string;
  formationsCreated: string;
  assignmentsCreated: string;
  importMoreFiles: string;
  guide: string;
  // Mapping fields
  titleField: string;
  locationField: string;
  durationField: string;
  cadreField: string;
  maitriseField: string;
  executionField: string;
  budgetField: string;
  idField: string;
  nameField: string;
  specialityField: string;
  gradeField: string;
  departmentIdField: string;
  ateStatusField: string;
  isActiveField: string;
  startDateField: string;
  subDepartmentIdField: string;
  jobTitleField: string;
  birthDateField: string;
  diplomaField: string;
  diplomaDateField: string;
  emailField: string;
  phoneField: string;
  hoursField: string;
  recurrenceField: string;
  groupField: string;
};

export const DATA_IMPORT_EN: dataImportTranslation = {
  dataImport: "Data Import",
  importation: "Import",
  configuration: "Configuration",
  columnMapping: "Column Mapping",
  reset: "Reset",
  internalField: "Internal Field",
  excelColumn: "Excel Column",
  enterColumnPlaceholder: "Enter column name...",
  backToConfig: "Back to Configuration",
  preview: "Preview",
  notDefined: "Not defined",
  validateMapping: "Validate Mapping",
  invalidMapping: "Invalid Mapping",
  menu: "Menu",
  toastMappingReset: "Mapping Reset",
  toastMappingResetDesc: "Default columns have been restored.",
  formationPlan: "Training Plan",
  formationPlanDesc: "Budgets and annual catalog",
  personnel: "Personnel",
  personnelDesc: "Workforce and grades",
  teachers: "Trainers",
  teachersDesc: "External database",
  recurringPrograms: "Recurring Progs.",
  recurringProgramsDesc: "Standard ATE programs",
  loadingAccounts: "Loading accounts...",
  noAccountFound: "No account found",
  adjustSearch: "Adjust your search or create a new account.",
  // Importers
  importPersonnel: "Personnel Import",
  importFormation: "Training Plan Import",
  importTeachers: "Trainers Import",
  importRecurring: "Recurring Programs Import",
  updateDatabaseDesc: "Update the employee database from an Excel file.",
  updatePlanDesc: "Multiple Excel files accepted simultaneously.",
  dragDropFile: "Drag your file here",
  clickOrDrag: "Click or drag your files",
  fileSupportDesc: "Supports Nom, Grade, Speciality and Entry Date.",
  planSupportDesc: "Format 'Annual Training Budget' (.xlsx / .xls) — multiple files accepted",
  noDataDetected: "No {type} detected in file.",
  fileReadError: "Failed to read file",
  criticalError: "Critical error",
  importingLabel: "Processing {name}...",
  importingTitle: "Import in Progress",
  fileCount: "File {index} of {total}",
  importComplete: "Import Complete",
  addedCount: "{count} added",
  updatedCount: "{count} updated",
  skippedCount: "{count} skipped",
  reused: "Reused",
  assignments: "Assignments",
  errorsCount: "Errors ({count})",
  errors: "Errors",
  created: "Created",
  updated: "Updated",
  importAnotherFile: "Import another file",
  finish: "Finish",
  cancel: "Cancel",
  startImport: "Start Import",
  totalRows: "Total Rows",
  validRows: "Valid {type}",
  detectedErrors: "Detected Errors",
  othersRows: "And {count} other rows...",
  parsing: "Analyzing...",
  addMoreFiles: "Add more files",
  importFile: "Import {count} file",
  importFiles: "Import {count} files",
  filesProcessed: "Files Processed",
  formationsCreated: "Trainings Created",
  assignmentsCreated: "Assignments Created",
  importMoreFiles: "Import more files",
  guide: "Guide",
  // Mapping fields
  titleField: "Nature & Speciality",
  locationField: "Location",
  durationField: "Duration Days",
  cadreField: "Cadre",
  maitriseField: "Maitrise",
  executionField: "Execution",
  budgetField: "Budget DA",
  idField: "ID",
  nameField: "Nom",
  specialityField: "Spécialité",
  gradeField: "Grade",
  departmentIdField: "Département",
  ateStatusField: "Statut ATE",
  isActiveField: "Actif",
  startDateField: "Date d'Entrée",
  subDepartmentIdField: "Sous-Département",
  jobTitleField: "Poste de Travail",
  birthDateField: "Date de Naissance",
  diplomaField: "Diplôme",
  diplomaDateField: "Date du Diplôme",
  emailField: "Email",
  phoneField: "Phone",
  hoursField: "Heures",
  recurrenceField: "Récurrence (mois)",
  groupField: "Groupe Cible",
};

export const DATA_IMPORT_FR: dataImportTranslation = {
  dataImport: "Importation",
  importation: "Importation",
  configuration: "Configuration",
  columnMapping: "Mappage des colonnes",
  reset: "Réinitialiser",
  internalField: "Champ Interne",
  excelColumn: "Colonne Excel",
  enterColumnPlaceholder: "Entrez le nom de la colonne...",
  backToConfig: "Retour à la configuration",
  preview: "Aperçu",
  notDefined: "Non défini",
  validateMapping: "Valider le mappage",
  invalidMapping: "Mappage invalide",
  menu: "Menu",
  toastMappingReset: "Mappage réinitialisé",
  toastMappingResetDesc: "Les colonnes par défaut ont été restaurées.",
  formationPlan: "Plan de Formation",
  formationPlanDesc: "Budgets et catalogue annuel",
  personnel: "Personnel",
  personnelDesc: "Effectif et grades",
  teachers: "Formateurs",
  teachersDesc: "Base de données externes",
  recurringPrograms: "Prog. Récurrents",
  recurringProgramsDesc: "Programmes ATE standard",
  loadingAccounts: "Chargement des comptes…",
  noAccountFound: "Aucun compte trouvé",
  adjustSearch: "Ajustez votre recherche ou créez un nouveau compte.",
  // Importers
  importPersonnel: "Importation du Personnel",
  importFormation: "Importation du Plan de Formation",
  importTeachers: "Importation des Formateurs",
  importRecurring: "Importation des Programmes Récurrents",
  updateDatabaseDesc: "Mettez à jour la base de données des employés à partir d'un fichier Excel.",
  updatePlanDesc: "Plusieurs fichiers Excel acceptés simultanément.",
  dragDropFile: "Glissez votre fichier personnel",
  clickOrDrag: "Cliquez ou glissez vos fichiers",
  fileSupportDesc: "Prend en charge Nom, Grade, Spécialité et Date d'entrée.",
  planSupportDesc: "Format « Budget Annuel de Formation » (.xlsx / .xls) — plusieurs fichiers acceptés",
  noDataDetected: "Aucun {type} détecté dans le fichier.",
  fileReadError: "Échec de la lecture du fichier",
  criticalError: "Erreur critique",
  importingLabel: "Traitement de {name}…",
  importingTitle: "Importation en cours",
  fileCount: "Fichier {index} sur {total}",
  importComplete: "Importation terminée",
  addedCount: "{count} ajoutés",
  updatedCount: "{count} mis à jour",
  skippedCount: "{count} ignorés",
  reused: "Réutilisées",
  assignments: "Affectations",
  errorsCount: "Erreurs ({count})",
  errors: "Erreurs",
  created: "Créés",
  updated: "Mis à jour",
  importAnotherFile: "Importer un autre fichier",
  finish: "Terminer",
  cancel: "Annuler",
  startImport: "Lancer l'importation",
  totalRows: "Total lignes",
  validRows: "{type} valides",
  detectedErrors: "Erreurs détectées",
  othersRows: "Et {count} autres lignes…",
  parsing: "Analyse en cours…",
  addMoreFiles: "Ajouter d'autres fichiers",
  importFile: "Importer {count} fichier",
  importFiles: "Importer {count} fichiers",
  filesProcessed: "Fichiers traités",
  formationsCreated: "Formations créées",
  assignmentsCreated: "Affectations créées",
  importMoreFiles: "Importer d'autres fichiers",
  guide: "Guide",
  // Mapping fields
  titleField: "Nature & Spécialité",
  locationField: "Lieu",
  durationField: "Durée Jrs",
  cadreField: "Cadre",
  maitriseField: "Maitrise",
  executionField: "Execution",
  budgetField: "Budget DA",
  idField: "ID",
  nameField: "Nom",
  specialityField: "Spécialité",
  gradeField: "Grade",
  departmentIdField: "Département",
  ateStatusField: "Statut ATE",
  isActiveField: "Actif",
  startDateField: "Date d'Entrée",
  subDepartmentIdField: "Sous-Département",
  jobTitleField: "Poste de Travail",
  birthDateField: "Date de Naissance",
  diplomaField: "Diplôme",
  diplomaDateField: "Date du Diplôme",
  emailField: "Email",
  phoneField: "Téléphone",
  hoursField: "Heures",
  recurrenceField: "Récurrence (mois)",
  groupField: "Groupe Cible",
};

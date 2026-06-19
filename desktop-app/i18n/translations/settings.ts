type settingsTranslation = {
  systemSettings: string;
  navigation: string;
  homePage: string;
  homePageDesc: string;
  preferences: string;
  autoRefresh: string;
  autoRefreshDesc: string;
  interfaceLanguage: string;
  langWarning: string;
  infrastructure: string;
  webPortal: string;
  webPortalDesc: string;
  manage: string;
  budgetProfiles: string;
  budgetProfilesDesc: string;
  configure: string;
  help: string;
  userGuide: string;
  userGuideDesc: string;
  openGuide: string;
  account: string;
  roleAdmin: string;
  roleManager: string;
  logout: string;
  backupRestore: string;
  exportDb: string;
  exportDbDesc: string;
  exporting: string;
  export: string;
  restoreBackup: string;
  restoreBackupDesc: string;
  restored: string;
  error: string;
  restoring: string;
  restore: string;
  dangerousZone: string;
  irreversibleAction: string;
  resetDb: string;
  resetDbDesc: string;
  deleteAll: string;
  wipeConfirmTitle: string;
  wipeConfirmBody: string;
  wipeDataList: string;
  wipeTypePhrase: string;
  deletePermanently: string;
  cancel: string;
  wipingDb: string;
  pleaseWaitWipe: string;
  baseReset: string;
  wipeDoneDesc: string;
  close: string;
  retry: string;
  wipeError: string;
  wipeErrorHint: string;
  budgetProfilesTitle: string;
  newProfile: string;
  loading: string;
  profilesDefined: string;
  agentsAssigned: string;
  unassigned: string;
  defaultProfile: string;
  applyToUnassigned: string;
  configuredProfiles: string;
  noProfileDefined: string;
  createFirstProfile: string;
  edit: string;
  assignAgents: string;
  setDefault: string;
  delete: string;
  mission: string;
  transport: string;
  maxDays: string;
  perNight: string;
  perDay: string;
  days: string;
  missionPerNight: string;
  transportPerNight: string;
  createProfile: string;
  editProfile: string;
  profileInfo: string;
  profileName: string;
  missionFee: string;
  transportFee: string;
  maxDaysLabel: string;
  setDefaultLabel: string;
  setDefaultSub: string;
  assignToAgents: string;
  optional: string;
  rulesCumulative: string;
  fillRequired: string;
  save: string;
  assignRules: string;
  assign: string;
  deleteProfileTitle: string;
  deleteProfileDesc: string;
  webPortalTitle: string;
  totalAccounts: string;
  active: string;
  inactive: string;
  searchPlaceholderWeb: string;
  unlockedPasswords: string;
  newAccount: string;
  loadingAccounts: string;
  noAccountFound: string;
  adjustSearch: string;
  username: string;
  department: string;
  password: string;
  status: string;
  createdAt: string;
  actions: string;
  deleteAccountTitle: string;
  deleteAccountDesc: string;
  adminVerify: string;
  confirmIdentity: string;
  adminVerifyDesc: string;
  adminPassword: string;
  accessDenied: string;
  yourPassword: string;
  unlock: string;
  verifying: string;
  createManagerAccount: string;
  usernameLabel: string;
  passwordLabel: string;
  securePassword: string;
  deptAlreadyHasAccount: string;
  cannotCreateAccount: string;
  creating: string;
  reveal: string;
  hide: string;
  copyPassword: string;
  activeStatus: string;
  inactiveStatus: string;
  verifyRequired: string;
  defineRules: string;
  rulesUnionHint: string;
  applyToCount: string;
  applyToCountSingle: string;
  noRuleHint: string;
  addRule: string;
  agentsMatching: string;
  agentsMatchingSingle: string;
  andOthers: string;
  noOption: string;
  subDeptPlaceholder: string;
  searchAgentPlaceholder: string;
  agentNamePlaceholder: string;
  noAgentFound: string;
  ruleAll: string;
  ruleSubDept: string;
  ruleGrade: string;
  ruleSubDeptGrade: string;
  ruleEmployee: string;
  cadre: string;
  maitrise: string;
  execution: string;
  sessionMode: string;
  sessionModeDesc: string;
  sessionEachLaunch: string;
  sessionOncePerDay: string;
  adminAccount: string;
  adminAccountDesc: string;
  changePassword: string;
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
  passwordMismatch: string;
  passwordChanged: string;
  passwordChangedDesc: string;
  currentPasswordWrong: string;
  saving: string;
  landingHub: string;
  landingDashboard: string;
  languageFrench: string;
  languageEnglish: string;
  systemLogsNav: string;
  systemLogsNavDesc: string;
  systemLogsTitle: string;
  systemLogsAccent: string;
  systemLogsAllEntities: string;
  systemLogsAllActions: string;
  systemLogsLoadError: string;
  systemLogsEmpty: string;
  networkError: string;
  httpError: string;
  exampleUsername: string;
  blurMoney: string;
  blurMoneyDesc: string;
};

export const SETTINGS_EN: settingsTranslation = {
  systemSettings: "System Settings",
  navigation: "Navigation",
  homePage: "Home Page",
  homePageDesc: "Screen shown after login.",
  preferences: "Preferences",
  autoRefresh: "Auto-refresh",
  autoRefreshDesc: "Reloads data in background every 30 seconds.",
  interfaceLanguage: "Interface Language",
  langWarning: "Full translation will be available in a future version.",
  infrastructure: "Infrastructure",
  webPortal: "Web Portal",
  webPortalDesc: "Manage the public portal, deployments and its status.",
  manage: "Manage",
  budgetProfiles: "Budget Profiles",
  budgetProfilesDesc: "Per diem rates, mission fees and transport profiles.",
  configure: "Configure",
  help: "Help",
  userGuide: "User Guide",
  userGuideDesc: "Open the documentation in your browser.",
  openGuide: "Open",
  account: "Account",
  roleAdmin: "Role: Administrator",
  roleManager: "Role: Manager",
  logout: "Logout",
  backupRestore: "Backup & Restore",
  exportDb: "Export Database",
  exportDbDesc: "Download a JSON file containing all data.",
  exporting: "Exporting…",
  export: "Export",
  restoreBackup: "Restore from Backup",
  restoreBackupDesc: "Replace all data with backup file content.",
  restored: "Restored",
  error: "Error",
  restoring: "Restoring…",
  restore: "Restore",
  dangerousZone: "Dangerous Zone",
  irreversibleAction: "Irreversible Action",
  resetDb: "Reset Database",
  resetDbDesc: "Deletes **all operational data** — agents, trainings, sessions, departments, trainers and histories. Accounts, budget profiles and settings are preserved. This action is **irreversible**.",
  deleteAll: "Delete Everything",
  wipeConfirmTitle: "Reset Database",
  wipeConfirmBody: "This operation will erase **all operational data** from the database:",
  wipeDataList: "Agents, Directions, Trainings, ATE Sessions, Trainers, Histories, Logs",
  wipeTypePhrase: "To confirm, type {phrase} below:",
  deletePermanently: "Delete permanently",
  cancel: "Cancel",
  wipingDb: "Wiping database…",
  pleaseWaitWipe: "Please wait while all resources are being deleted.",
  baseReset: "Database Reset",
  wipeDoneDesc: "All data has been deleted. You will be logged out.",
  close: "Close",
  retry: "Retry",
  wipeError: "Error during deletion:",
  wipeErrorHint: "Some data might have been deleted. Reload the app and try again if needed.",
  budgetProfilesTitle: "Budget Profiles",
  newProfile: "New Profile",
  loading: "Loading…",
  profilesDefined: "Profiles defined",
  agentsAssigned: "Agents assigned",
  unassigned: "Unassigned",
  defaultProfile: "Default Profile",
  applyToUnassigned: "Apply to {count} unassigned",
  configuredProfiles: "Configured Profiles",
  noProfileDefined: "No profile defined",
  createFirstProfile: "Create your first budget profile.",
  edit: "Edit",
  assignAgents: "Assign Agents",
  setDefault: "Set as Default",
  delete: "Delete",
  mission: "Mission",
  transport: "Transport",
  maxDays: "Max Days",
  perNight: "/ night",
  perDay: "/ day",
  days: "days",
  missionPerNight: "Mission/night",
  transportPerNight: "Transport/night",
  createProfile: "Create Profile",
  editProfile: "Edit Profile",
  profileInfo: "Profile Information",
  profileName: "Profile Name *",
  missionFee: "Mission Fee (DA) *",
  transportFee: "Transport Fee (DA) *",
  maxDaysLabel: "Max Number of Days *",
  setDefaultLabel: "Set as default profile",
  setDefaultSub: "Applies to agents without specific profile",
  assignToAgents: "Assign to agents",
  optional: "(optional)",
  rulesCumulative: "Rules are cumulative — the union of matches is assigned.",
  fillRequired: "Please fill in all required fields.",
  save: "Save",
  assignRules: "Assignment Rules",
  assign: "Assign",
  deleteProfileTitle: "Delete Profile",
  deleteProfileDesc: "Will delete \"{name}\". Assigned agents will be unassigned from this profile.",
  webPortalTitle: "Web Portal Users",
  totalAccounts: "Total Accounts",
  active: "Active",
  inactive: "Inactive",
  searchPlaceholderWeb: "Search by user or department…",
  unlockedPasswords: "Passwords Unlocked",
  newAccount: "New Account",
  loadingAccounts: "Loading accounts…",
  noAccountFound: "No account found",
  adjustSearch: "Adjust your search or create a new account.",
  username: "User",
  department: "Department",
  password: "Password",
  status: "Status",
  createdAt: "Created At",
  actions: "Actions",
  deleteAccountTitle: "Delete Account",
  deleteAccountDesc: "Will permanently delete account \"{name}\". The manager will lose all access to the portal.",
  adminVerify: "Admin Verification",
  confirmIdentity: "Confirm your identity",
  adminVerifyDesc: "Enter your administrator password to unlock password visibility for this session.",
  adminPassword: "Admin Password",
  accessDenied: "Access denied — incorrect password",
  yourPassword: "Your password",
  unlock: "Unlock",
  verifying: "Verifying…",
  createManagerAccount: "Create Manager Account",
  usernameLabel: "Username",
  passwordLabel: "Password",
  securePassword: "Secure password",
  deptAlreadyHasAccount: "This department already has a manager account.",
  cannotCreateAccount: "Unable to create account.",
  creating: "Creating…",
  reveal: "Show",
  hide: "Hide",
  copyPassword: "Copy Password",
  activeStatus: "Active",
  inactiveStatus: "Inactive",
  verifyRequired: "Verification required",
  defineRules: "Define Rules",
  rulesUnionHint: "The union of all rules will be assigned to this profile.",
  applyToCount: "Apply to {count} agents",
  applyToCountSingle: "Apply to {count} agent",
  noRuleHint: "No rule — the profile will be created without automatic assignment.",
  addRule: "Add a rule",
  agentsMatching: "{count} agents matching",
  agentsMatchingSingle: "{count} agent matching",
  andOthers: "+{count} others",
  noOption: "No option",
  subDeptPlaceholder: "— Sub-direction —",
  searchAgentPlaceholder: "Search an agent…",
  agentNamePlaceholder: "Agent name…",
  noAgentFound: "No agent found",
  ruleAll: "All agents",
  ruleSubDept: "Entire sub-direction",
  ruleGrade: "Grade (all directions)",
  ruleSubDeptGrade: "Sub-direction + grade",
  ruleEmployee: "Specific agent",
  cadre: "Cadre",
  maitrise: "Maitrise",
  execution: "Execution",
  sessionMode: "Login Session",
  sessionModeDesc: "How often the app requires a sign-in at launch.",
  sessionEachLaunch: "Each Launch",
  sessionOncePerDay: "Once per Day",
  adminAccount: "Admin Account",
  adminAccountDesc: "Change the administrator password used to access this desktop app.",
  changePassword: "Change Password",
  currentPassword: "Current Password",
  newPassword: "New Password",
  confirmNewPassword: "Confirm New Password",
  passwordMismatch: "Passwords do not match",
  passwordChanged: "Password changed",
  passwordChangedDesc: "The administrator password has been updated.",
  currentPasswordWrong: "Current password is incorrect",
  saving: "Saving…",
  landingHub: "Hub",
  landingDashboard: "Dashboard",
  languageFrench: "Français",
  languageEnglish: "English",
  systemLogsNav: "System Logs",
  systemLogsNavDesc: "Audit trail of all create, update and delete operations across every entity.",
  systemLogsTitle: "System",
  systemLogsAccent: "Logs",
  systemLogsAllEntities: "All entities",
  systemLogsAllActions: "All actions",
  systemLogsLoadError: "Failed to load logs",
  systemLogsEmpty: "No log entries match the current filters.",
  networkError: "Network error",
  httpError: "Error {status}",
  exampleUsername: "e.g. dir_finance",
  blurMoney: "Blur Financial Data",
  blurMoneyDesc: "Hide monetary values across all finance screens.",
};

export const SETTINGS_FR: settingsTranslation = {
  systemSettings: "Paramètres Système",
  navigation: "Navigation",
  homePage: "Page d'accueil",
  homePageDesc: "Écran affiché après la connexion.",
  preferences: "Préférences",
  autoRefresh: "Actualisation automatique",
  autoRefreshDesc: "Recharge les données en arrière-plan toutes les 30 secondes.",
  interfaceLanguage: "Langue de l'interface",
  langWarning: "La traduction complète sera disponible dans une prochaine version.",
  infrastructure: "Infrastructure",
  webPortal: "Portail web",
  webPortalDesc: "Gérez le portail public, les déploiements et son statut.",
  manage: "Gérer",
  budgetProfiles: "Profils budgétaires",
  budgetProfilesDesc: "Taux de per diem, frais de mission et profils de transport.",
  configure: "Configurer",
  help: "Aide",
  userGuide: "Guide d'utilisation",
  userGuideDesc: "Ouvre la documentation dans votre navigateur.",
  openGuide: "Ouvrir",
  account: "Compte",
  roleAdmin: "Rôle : Administrateur",
  roleManager: "Rôle : Gestionnaire",
  logout: "Déconnexion",
  backupRestore: "Sauvegarde & Restauration",
  exportDb: "Exporter la base de données",
  exportDbDesc: "Télécharge un fichier JSON contenant l'intégralité des données.",
  exporting: "Export…",
  export: "Exporter",
  restoreBackup: "Restaurer depuis une sauvegarde",
  restoreBackupDesc: "Remplace toutes les données par celles du fichier de sauvegarde.",
  restored: "Restauré",
  error: "Erreur",
  restoring: "Restauration…",
  restore: "Restaurer",
  dangerousZone: "Zone dangereuse",
  irreversibleAction: "Action irréversible",
  resetDb: "Réinitialiser la base de données",
  resetDbDesc: "Supprime **toutes les données opérationnelles** — agents, formations, sessions, directions, formateurs et historiques. Les comptes, profils budgétaires et paramètres sont conservés. Cette action est **irréversible**.",
  deleteAll: "Tout supprimer",
  wipeConfirmTitle: "Réinitialiser la base de données",
  wipeConfirmBody: "Cette opération va effacer **toutes les données opérationnelles** de la base :",
  wipeDataList: "Agents, Directions, Formations, Sessions ATE, Formateurs, Historiques, Journaux",
  wipeTypePhrase: "Pour confirmer, tapez {phrase} ci-dessous :",
  deletePermanently: "Tout supprimer définitivement",
  cancel: "Annuler",
  wipingDb: "Formatage de la base de données…",
  pleaseWaitWipe: "Veuillez patienter pendant la suppression de toutes les ressources.",
  baseReset: "Base réinitialisée",
  wipeDoneDesc: "Toutes les données ont été supprimées. Vous allez être déconnecté.",
  close: "Fermer",
  retry: "Réessayer",
  wipeError: "Erreur lors de la suppression :",
  wipeErrorHint: "Certaines données ont peut-être été supprimées. Rechargez l'application et recommencez si nécessaire.",
  budgetProfilesTitle: "Profils Budgétaires",
  newProfile: "Nouveau profil",
  loading: "Chargement…",
  profilesDefined: "Profils définis",
  agentsAssigned: "Agents assignés",
  unassigned: "Sans profil",
  defaultProfile: "Profil par défaut",
  applyToUnassigned: "Appliquer aux {count} sans profil",
  configuredProfiles: "Profils configurés",
  noProfileDefined: "Aucun profil défini",
  createFirstProfile: "Créez votre premier profil budgétaire.",
  edit: "Modifier",
  assignAgents: "Assigner des agents",
  setDefault: "Définir par défaut",
  delete: "Supprimer",
  mission: "Mission",
  transport: "Transport",
  maxDays: "Max jours",
  perNight: "/ nuit",
  perDay: "/ jour",
  days: "jours",
  missionPerNight: "Mission/nuit",
  transportPerNight: "Transport/nuit",
  createProfile: "Créer un profil",
  editProfile: "Modifier le profil",
  profileInfo: "Informations du profil",
  profileName: "Nom du profil *",
  missionFee: "Frais mission (DA) *",
  transportFee: "Frais transport (DA) *",
  maxDaysLabel: "Nombre max de jours *",
  setDefaultLabel: "Définir comme profil par défaut",
  setDefaultSub: "S'applique aux agents sans profil spécifique",
  assignToAgents: "Assigner à des agents",
  optional: "(optionnel)",
  rulesCumulative: "Les règles sont cumulatives — l'union des correspondances est assignée.",
  fillRequired: "Veuillez remplir tous les champs obligatoires.",
  save: "Sauvegarder",
  assignRules: "Règles d'assignation",
  assign: "Assigner",
  deleteProfileTitle: "Supprimer le profil",
  deleteProfileDesc: "Supprimera «{name}». Les agents assignés seront désassignés de ce profil.",
  webPortalTitle: "Portail Web Utilisateurs",
  totalAccounts: "Total comptes",
  active: "Actifs",
  inactive: "Inactifs",
  searchPlaceholderWeb: "Rechercher par utilisateur ou direction…",
  unlockedPasswords: "Mots de passe déverrouillés",
  newAccount: "Nouveau compte",
  loadingAccounts: "Chargement des comptes…",
  noAccountFound: "Aucun compte trouvé",
  adjustSearch: "Ajustez votre recherche ou créez un nouveau compte.",
  username: "Utilisateur",
  department: "Direction",
  password: "Mot de passe",
  status: "Statut",
  createdAt: "Créé le",
  actions: "Actions",
  deleteAccountTitle: "Supprimer le compte",
  deleteAccountDesc: "Supprimera définitivement le compte \"{name}\". Le gestionnaire perdra tout accès au portail.",
  adminVerify: "Vérification admin",
  confirmIdentity: "Confirmez votre identité",
  adminVerifyDesc: "Entrez votre mot de passe administrateur pour déverrouiller la visibilité des mots de passe pour cette session.",
  adminPassword: "Mot de passe admin",
  accessDenied: "Accès refusé — mot de passe incorrect",
  yourPassword: "Votre mot de passe",
  unlock: "Déverrouiller",
  verifying: "Vérification…",
  createManagerAccount: "Créer un compte gestionnaire",
  usernameLabel: "Nom d'utilisateur",
  passwordLabel: "Mot de passe",
  securePassword: "Mot de passe sécurisé",
  deptAlreadyHasAccount: "Cette direction a déjà un compte gestionnaire.",
  cannotCreateAccount: "Impossible de créer le compte.",
  creating: "Création…",
  reveal: "Afficher",
  hide: "Masquer",
  copyPassword: "Copier le mot de passe",
  activeStatus: "Actif",
  inactiveStatus: "Inactif",
  verifyRequired: "Vérification requise",
  defineRules: "Définir les règles",
  rulesUnionHint: "L'union de toutes les règles sera assignée à ce profil.",
  applyToCount: "Appliquer à {count} agents",
  applyToCountSingle: "Appliquer à {count} agent",
  noRuleHint: "Aucune règle — le profil sera créé sans assignation automatique.",
  addRule: "Ajouter une règle",
  agentsMatching: "{count} agents correspondants",
  agentsMatchingSingle: "{count} agent correspondant",
  andOthers: "+{count} autres",
  noOption: "Aucune option",
  subDeptPlaceholder: "— Sous-direction —",
  searchAgentPlaceholder: "Rechercher un agent…",
  agentNamePlaceholder: "Nom de l'agent…",
  noAgentFound: "Aucun agent trouvé",
  ruleAll: "Tous les agents",
  ruleSubDept: "Sous-direction entière",
  ruleGrade: "Grade (toutes directions)",
  ruleSubDeptGrade: "Sous-direction + grade",
  ruleEmployee: "Agent spécifique",
  cadre: "Cadre",
  maitrise: "Maîtrise",
  execution: "Exécution",
  sessionMode: "Session de connexion",
  sessionModeDesc: "Fréquence de demande du mot de passe au démarrage.",
  sessionEachLaunch: "À chaque lancement",
  sessionOncePerDay: "Une fois par jour",
  adminAccount: "Compte Administrateur",
  adminAccountDesc: "Modifier le mot de passe administrateur utilisé pour accéder à cette application.",
  changePassword: "Changer le mot de passe",
  currentPassword: "Mot de passe actuel",
  newPassword: "Nouveau mot de passe",
  confirmNewPassword: "Confirmer le nouveau mot de passe",
  passwordMismatch: "Les mots de passe ne correspondent pas",
  passwordChanged: "Mot de passe modifié",
  passwordChangedDesc: "Le mot de passe administrateur a été mis à jour.",
  currentPasswordWrong: "Le mot de passe actuel est incorrect",
  saving: "Enregistrement…",
  landingHub: "Hub",
  landingDashboard: "Tableau de bord",
  languageFrench: "Français",
  languageEnglish: "English",
  systemLogsNav: "Journaux système",
  systemLogsNavDesc: "Piste d'audit de toutes les opérations de création, mise à jour et suppression sur chaque entité.",
  systemLogsTitle: "Journaux",
  systemLogsAccent: "Système",
  systemLogsAllEntities: "Toutes les entités",
  systemLogsAllActions: "Toutes les actions",
  systemLogsLoadError: "Échec du chargement des journaux",
  systemLogsEmpty: "Aucune entrée ne correspond aux filtres actuels.",
  networkError: "Erreur réseau",
  httpError: "Erreur {status}",
  exampleUsername: "ex. dir_finance",
  blurMoney: "Masquer les montants",
  blurMoneyDesc: "Applique un flou sur les valeurs monétaires dans toutes les pages financières.",
};

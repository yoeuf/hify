export type AuthTranslation = {
  welcomeTitle: string;
  welcomeDesc: string;
  invalidPassword: string;
  brandName: string;
  brandSubtitle: string;
  brandTagline: string;
  logoAlt: string;
  accessTitle: string;
  accessDesc: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  authenticating: string;
  unlockDashboard: string;
};

export const AUTH_EN: AuthTranslation = {
  welcomeTitle: "Welcome back!",
  welcomeDesc: "Authenticating profile...",
  invalidPassword: "Invalid password",
  brandName: "HIFY",
  brandSubtitle: "Admin Desktop",
  brandTagline: "Secure access to the Hify administrative panel. Manage departments, personnel, and budgets with precision.",
  logoAlt: "Hify",
  accessTitle: "Admin Access",
  accessDesc: "Enter the administrator password to continue",
  passwordLabel: "Password",
  passwordPlaceholder: "••••••••",
  authenticating: "Authenticating…",
  unlockDashboard: "Unlock Dashboard",
};

export const AUTH_FR: AuthTranslation = {
  welcomeTitle: "Bon retour !",
  welcomeDesc: "Authentification du profil...",
  invalidPassword: "Mot de passe invalide",
  brandName: "HIFY",
  brandSubtitle: "Admin Desktop",
  brandTagline: "Accès sécurisé au panneau administratif Hify. Gérez les directions, le personnel et les budgets avec précision.",
  logoAlt: "Hify",
  accessTitle: "Accès administrateur",
  accessDesc: "Saisissez le mot de passe administrateur pour continuer",
  passwordLabel: "Mot de passe",
  passwordPlaceholder: "••••••••",
  authenticating: "Authentification…",
  unlockDashboard: "Déverrouiller le tableau de bord",
};

import { buildModuleConfig } from "l_i18n";
import { HOME_EN, HOME_FR } from "./home";
import { DASHBOARD_EN, DASHBOARD_FR } from "./dashboard";
import { EMPLOYEES_EN, EMPLOYEES_FR } from "./employees";
import { SETTINGS_EN, SETTINGS_FR } from "./settings";
import { DATA_IMPORT_EN, DATA_IMPORT_FR } from "./data-import";
import { DEPARTMENTS_EN, DEPARTMENTS_FR } from "./departments";
import { ATE_EN, ATE_FR } from "./ate";
import { FINANCE_EN, FINANCE_FR } from "./finance";
import { REPORTS_EN, REPORTS_FR } from "./reports";
import { AUTH_EN, AUTH_FR } from "./auth";
import { REALISATION_EN, REALISATION_FR } from "./realisation";

type TranslationModule = typeof HOME_EN;
type ModuleMap = Record<string, Partial<Record<string, TranslationModule>>>;

export const modules = buildModuleConfig({
  home: {
    en: HOME_EN,
    fr: HOME_FR,
  },
  dashboard: {
    en: DASHBOARD_EN,
    fr: DASHBOARD_FR,
  },
  employees: {
    en: EMPLOYEES_EN,
    fr: EMPLOYEES_FR,
  },
  settings: {
    en: SETTINGS_EN,
    fr: SETTINGS_FR,
  },
  dataImport: {
    en: DATA_IMPORT_EN,
    fr: DATA_IMPORT_FR,
  },
  departments: {
    en: DEPARTMENTS_EN,
    fr: DEPARTMENTS_FR,
  },
  ate: {
    en: ATE_EN,
    fr: ATE_FR,
  },
  finance: {
    en: FINANCE_EN,
    fr: FINANCE_FR,
  },
  reports: {
    en: REPORTS_EN,
    fr: REPORTS_FR,
  },
  auth: {
    en: AUTH_EN,
    fr: AUTH_FR,
  },
  realisation: {
    en: REALISATION_EN,
    fr: REALISATION_FR,
  },
}) as unknown as ModuleMap;

export const moduleNames = Object.keys(modules);
export type Modules = typeof modules;
export type ModuleName = keyof Modules;
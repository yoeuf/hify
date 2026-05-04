import { modules, moduleNames } from "./translations";

type Language = 'en' | 'fr' ;

export const MODULES = moduleNames;
export const TRANSLATION_CONFIG: {
  AVAILABLE_LANGUAGES: Language[];
  DEFAULT_LANGUAGE: Language;
  ENABLE_CACHING: boolean;
  // API_ENDPOINT?: string;
  RTL_LANGUAGES: Language[];
  LANGUAGE_NAMES: Record<Language, string>;
  localModules: typeof modules;
} = {
  AVAILABLE_LANGUAGES: ['en','fr'],
  DEFAULT_LANGUAGE: 'en',
  ENABLE_CACHING: true,
  RTL_LANGUAGES: [],

  // API_ENDPOINT: '/api/translations',
  LANGUAGE_NAMES: {
    en: 'English',
    fr: 'Français',
  },
  localModules: modules,
};
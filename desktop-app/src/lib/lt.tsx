/**
 * Drop-in replacement for the l_i18n library.
 *
 * Why: the upstream TranslationProvider gates children behind a `loading` flag,
 * which unmounts/remounts the entire app on every language switch (looks like a
 * page reload). Additionally, its t() function ignores the module name passed to
 * useTranslation(), so module-scoped key lookups silently fall back to the raw key.
 *
 * This implementation:
 *   - Loads translations synchronously from local modules (no network, no loading state)
 *   - Never unmounts children — language switch is a plain React re-render
 *   - Scopes t() to the module name given to useTranslation()
 *   - Keeps the same public API surface (TranslationProvider, useTranslation, buildModuleConfig)
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

// ── buildModuleConfig ────────────────────────────────────────────────────────
// Identical logic to the upstream library so existing translation files work
// without any changes.

function deepMerge(base: Record<string, any>, override: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = { ...base };
  for (const key of Object.keys(override)) {
    const v = override[key];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      result[key] = deepMerge(
        (base[key] && typeof base[key] === "object" ? base[key] : {}) as Record<string, any>,
        v as Record<string, any>
      );
    } else {
      result[key] = v;
    }
  }
  return result;
}

export function buildModuleConfig(
  translations: Record<string, Record<string, Record<string, any>>>
): Record<string, Record<string, any>> {
  const modules: Record<string, Record<string, any>> = {};
  for (const [moduleName, langs] of Object.entries(translations)) {
    const enBase = langs.en ?? {};
    const config: Record<string, any> = { en: enBase };
    for (const [lang, data] of Object.entries(langs)) {
      if (lang === "en") continue;
      config[lang] = deepMerge(enBase, data);
    }
    modules[moduleName] = config;
  }
  return modules;
}

// ── Context ──────────────────────────────────────────────────────────────────

type TFn = (key: string, params?: Record<string, any> | string, moduleName?: string | null) => string;

interface TranslationContextValue {
  translations: Record<string, any>;
  lang: string;
  language: string;
  changeLanguage: (lang: string) => Promise<void>;
  setLanguage: (lang: string) => Promise<void>;
  loading: boolean;
  isLoading: boolean;
  error: string | null;
  t: TFn;
  isRTL: boolean;
  availableLanguages: string[];
  languageNames: Record<string, string>;
}

const TranslationContext = createContext<TranslationContextValue | null>(null);

// ── TranslationProvider ──────────────────────────────────────────────────────

interface ProviderConfig {
  AVAILABLE_LANGUAGES?: string[];
  DEFAULT_LANGUAGE?: string;
  RTL_LANGUAGES?: string[];
  LANGUAGE_NAMES?: Record<string, string>;
  localModules?: Record<string, Record<string, any>>;
}

interface TranslationProviderProps {
  config: ProviderConfig;
  modules?: string[] | Record<string, any>;
  sort?: boolean;
  children: React.ReactNode;
}

export function TranslationProvider({ config, modules = [], children }: TranslationProviderProps) {
  const localModules = config.localModules ?? {};
  const modulesList = Array.isArray(modules) ? modules : Object.keys(localModules);

  const getTranslations = useCallback(
    (lang: string): Record<string, any> => {
      const result: Record<string, any> = {};
      for (const mod of modulesList) {
        const data = localModules[mod]?.[lang];
        if (data) result[mod] = data;
      }
      return result;
    },
    // modulesList is stable (module-level constant); localModules is stable too
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const savedLang =
    typeof localStorage !== "undefined"
      ? (localStorage.getItem("app_language") ?? null)
      : null;
  const initialLang = savedLang ?? config.DEFAULT_LANGUAGE ?? "en";

  const [language, setLang] = useState(initialLang);
  const [translations, setTranslations] = useState(() => getTranslations(initialLang));

  const changeLanguage = useCallback(
    async (newLang: string) => {
      const next = getTranslations(newLang);
      // Both state updates happen synchronously → single re-render, no unmount
      setLang(newLang);
      setTranslations(next);
      try { localStorage.setItem("app_language", newLang); } catch { /* noop */ }
    },
    [getTranslations]
  );

  const t = useCallback<TFn>(
    (key, params = {}) => {
      const keys = key.split(".");
      let value: any = translations;
      for (const k of keys) {
        if (value && typeof value === "object") value = value[k];
        else { value = undefined; break; }
      }
      if (typeof value !== "string") {
        if (typeof params === "string") return params;
        return key;
      }
      return value.replace(/\{(\w+)\}/g, (_: string, p: string) =>
        params && typeof params === "object" && params[p] !== undefined
          ? String(params[p])
          : `{${p}}`
      );
    },
    [translations]
  );

  const value = useMemo<TranslationContextValue>(
    () => ({
      translations,
      lang: language,
      language,
      changeLanguage,
      setLanguage: changeLanguage,
      loading: false,
      isLoading: false,
      error: null,
      t,
      isRTL: (config.RTL_LANGUAGES ?? []).includes(language),
      availableLanguages: config.AVAILABLE_LANGUAGES ?? [],
      languageNames: config.LANGUAGE_NAMES ?? {},
    }),
    [translations, language, changeLanguage, t, config]
  );

  // Children are ALWAYS rendered — no loading gate, no unmount on language switch.
  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}

// ── useTranslation ───────────────────────────────────────────────────────────
// When a moduleName is given, the returned t() is scoped to that module's
// translations so callers can write t("labels.instructor") instead of
// t("ate.labels.instructor").

export function useTranslation(moduleName?: string): TranslationContextValue {
  const ctx = useContext(TranslationContext);
  if (!ctx) throw new Error("useTranslation must be used within TranslationProvider");
  if (!moduleName) return ctx;

  const scopedT: TFn = (key, params = {}) => {
    const moduleData = ctx.translations[moduleName];
    if (!moduleData) return key;
    const keys = key.split(".");
    let value: any = moduleData;
    for (const k of keys) {
      if (value && typeof value === "object") value = value[k];
      else { value = undefined; break; }
    }
    if (typeof value !== "string") {
      if (typeof params === "string") return params;
      return key;
    }
    return value.replace(/\{(\w+)\}/g, (_: string, p: string) =>
      params && typeof params === "object" && params[p] !== undefined
        ? String(params[p])
        : `{${p}}`
    );
  };

  return { ...ctx, t: scopedT };
}

import { create } from "zustand";
import { persist } from "zustand/middleware";

type LandingPage = "hub" | "dashboard";
type Language    = "fr" | "en";

interface SettingsState {
  landingPage:    LandingPage;
  autoRefresh:    boolean;
  language:       Language;
  setLandingPage: (v: LandingPage) => void;
  setAutoRefresh: (v: boolean)     => void;
  setLanguage:    (v: Language)    => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      landingPage:    "hub",
      autoRefresh:    false,
      language:       "fr",
      setLandingPage: (v) => set({ landingPage: v }),
      setAutoRefresh: (v) => set({ autoRefresh: v }),
      setLanguage:    (v) => set({ language: v }),
    }),
    { name: "hify-settings" }
  )
);

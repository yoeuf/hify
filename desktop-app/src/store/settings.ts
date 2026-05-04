import { create } from "zustand";
import { persist } from "zustand/middleware";

type LandingPage  = "hub" | "dashboard";
type Language     = "fr" | "en";
export type SessionMode = "each-launch" | "once-per-day";

interface SettingsState {
  landingPage:    LandingPage;
  autoRefresh:    boolean;
  language:       Language;
  sessionMode:    SessionMode;
  setLandingPage: (v: LandingPage)  => void;
  setAutoRefresh: (v: boolean)      => void;
  setLanguage:    (v: Language)     => void;
  setSessionMode: (v: SessionMode)  => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      landingPage:    "hub",
      autoRefresh:    false,
      language:       "fr",
      sessionMode:    "each-launch",
      setLandingPage: (v) => set({ landingPage: v }),
      setAutoRefresh: (v) => set({ autoRefresh: v }),
      setLanguage:    (v) => set({ language: v }),
      setSessionMode: (v) => set({ sessionMode: v }),
    }),
    { name: "hify-settings" }
  )
);

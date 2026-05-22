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
  blurMoney:      boolean;
  setLandingPage: (v: LandingPage)  => void;
  setAutoRefresh: (v: boolean)      => void;
  setLanguage:    (v: Language)     => void;
  setSessionMode: (v: SessionMode)  => void;
  setBlurMoney:   (v: boolean)      => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      landingPage:    "hub",
      autoRefresh:    false,
      language:       "fr",
      sessionMode:    "each-launch",
      blurMoney:      false,
      setLandingPage: (v) => set({ landingPage: v }),
      setAutoRefresh: (v) => set({ autoRefresh: v }),
      setLanguage:    (v) => set({ language: v }),
      setSessionMode: (v) => set({ sessionMode: v }),
      setBlurMoney:   (v) => set({ blurMoney: v }),
    }),
    { name: "hify-settings" }
  )
);

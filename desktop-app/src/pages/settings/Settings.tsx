import React, { useState } from "react";
import BlankPage from "../../components/ui/BlankPage";
import { ArrowSlideButton } from "../../components/ui/CollectionButtons";
import { useNavigate } from "react-router-dom";
import { T, sans, mono, serif } from "../../lib/tokens";
import { useAuthStore } from "../../store/auth";
import { api } from "../../lib/api";
import { AlertTriangle, Trash2, Loader2, Check, X } from "lucide-react";

// ─── admin fetch helper (same base as desktop api) ───────────────────────────

const BASE = "http://127.0.0.1:3001";

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 204) return {} as T;
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore(s => s.logout);

  const [wipeOpen, setWipeOpen] = useState(false);

  return (
    <BlankPage
      eyebrow="Hify · Preferences"
      title="Settings"
      subtitle="Workspace preferences, theme, year, and account."
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <SettingCard
          title="Design Resources"
          description="Explore the Hify component library and design system."
          action={<ArrowSlideButton label="Open UI Library" onClick={() => navigate("/settings/uilib")} />}
        />
        <SettingCard
          title="Infrastructure"
          description="Manage the public web portal, deployments, and portal status."
          action={<ArrowSlideButton label="Manage Web App" onClick={() => navigate("/settings/webapp")} />}
        />
        <SettingCard
          title="Budget Profiles"
          description="Configure per-diem rates, mission fees, and transport profiles."
          action={<ArrowSlideButton label="Manage Profiles" onClick={() => navigate("/settings/budget-profiles")} />}
        />

        {/* ── Danger Zone ──────────────────────────────────────────────── */}
        <div style={{
          marginTop: 20,
          padding: "32px 40px",
          background: "#fef2f2",
          borderRadius: 20,
          border: "1.5px solid #fecaca",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <AlertTriangle size={16} style={{ color: "#ef4444" }} />
            <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: "#ef4444" }}>
              Zone dangereuse
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
            <div>
              <h3 style={{ fontFamily: sans, fontSize: 17, fontWeight: 700, margin: "0 0 4px", color: "#991b1b" }}>
                Réinitialiser la base de données
              </h3>
              <p style={{ fontFamily: sans, fontSize: 13, color: "#b91c1c", margin: 0, maxWidth: 500 }}>
                Supprime <strong>toutes les données</strong> — agents, formations, sessions, directions, utilisateurs web, configurations.
                Cette action est <strong>irréversible</strong>.
              </p>
            </div>
            <button
              onClick={() => setWipeOpen(true)}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "11px 22px", borderRadius: 12,
                background: "#ef4444", color: "#fff",
                border: "none", cursor: "pointer",
                fontFamily: mono, fontSize: 11, fontWeight: 800,
                textTransform: "uppercase", letterSpacing: "0.1em",
                boxShadow: "0 4px 14px rgba(239,68,68,0.35)",
                transition: "opacity 150ms", flexShrink: 0,
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = "0.88"}
              onMouseLeave={e => e.currentTarget.style.opacity = "1"}
            >
              <Trash2 size={14} />
              Tout supprimer
            </button>
          </div>
        </div>
      </div>

      {wipeOpen && (
        <WipeModal
          onClose={() => setWipeOpen(false)}
          onDone={() => { logout(); navigate("/login"); }}
        />
      )}
    </BlankPage>
  );
}

// ─── setting card ─────────────────────────────────────────────────────────────

const SettingCard: React.FC<{ title: string; description: string; action: React.ReactNode }> = ({ title, description, action }) => (
  <div style={{
    padding: "40px",
    background: T.surface,
    borderRadius: 20,
    border: `1px solid ${T.border}`,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  }}>
    <div>
      <h3 style={{ fontFamily: sans, fontSize: 18, margin: "0 0 4px" }}>{title}</h3>
      <p style={{ fontFamily: sans, fontSize: 14, color: T.muted, margin: 0 }}>{description}</p>
    </div>
    {action}
  </div>
);

// ─── wipe modal ───────────────────────────────────────────────────────────────

type WipePhase = "confirm" | "running" | "done" | "error";

const WipeModal: React.FC<{ onClose: () => void; onDone: () => void }> = ({ onClose, onDone }) => {
  const [phase, setPhase] = useState<WipePhase>("confirm");
  const [input, setInput] = useState("");
  const [stepIdx, setStepIdx] = useState(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const PHRASE = "SUPPRIMER";
  const confirmed = input.trim() === PHRASE;

  async function runWipe() {
    setPhase("running");
    try {
      // Single backend call to format the entire database
      await apiFetch("/api/system/wipe", { method: "POST" });
      setPhase("done");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Erreur lors du formatage.");
      setPhase("error");
    }
  }

  return (
    <>
      {/* backdrop */}
      <div
        onClick={phase === "confirm" ? onClose : undefined}
        style={{
          position: "fixed", inset: 0, zIndex: 50,
          background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
        }}
      />

      {/* dialog */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 51,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24,
      }}>
        <div style={{
          width: "min(520px, 100%)",
          background: "#fff", borderRadius: 24,
          boxShadow: "0 24px 80px rgba(0,0,0,0.2)",
          overflow: "hidden",
        }}>
          {/* red header */}
          <div style={{
            background: "linear-gradient(135deg, #ef4444, #dc2626)",
            padding: "28px 32px",
            display: "flex", alignItems: "flex-start", justifyContent: "space-between",
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <AlertTriangle size={20} style={{ color: "#fff" }} />
                <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: "rgba(255,255,255,0.8)" }}>
                  Action irréversible
                </span>
              </div>
              <h2 style={{ fontFamily: serif, fontSize: 28, fontWeight: 400, margin: 0, color: "#fff" }}>
                Réinitialiser la base de données
              </h2>
            </div>
            {phase === "confirm" && (
              <button onClick={onClose} style={{
                width: 34, height: 34, borderRadius: 8, border: "1px solid rgba(255,255,255,0.3)",
                background: "rgba(255,255,255,0.15)", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
              }}>
                <X size={16} />
              </button>
            )}
          </div>

          {/* body */}
          <div style={{ padding: "28px 32px 32px" }}>
            {phase === "confirm" && (
              <>
                <p style={{ fontFamily: sans, fontSize: 14, color: "#374151", lineHeight: 1.6, margin: "0 0 24px" }}>
                  Cette opération va effacer <strong>l'intégralité des données</strong> de la base :
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 28 }}>
                  {["Agents", "Directions", "Formations", "Sessions ATE", "Formateurs", "Profils budgétaires", "Historiques", "Utilisateurs web", "Configurations", "Journaux"].map(item => (
                    <div key={item} style={{ display: "flex", alignItems: "center", gap: 7, fontFamily: sans, fontSize: 13, color: "#6b7280" }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#ef4444", flexShrink: 0 }} />
                      {item}
                    </div>
                  ))}
                </div>

                <p style={{ fontFamily: sans, fontSize: 13, color: "#6b7280", margin: "0 0 16px" }}>
                  Pour confirmer, tapez <strong style={{ color: "#ef4444", fontFamily: mono }}>{PHRASE}</strong> ci-dessous :
                </p>
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={PHRASE}
                  autoFocus
                  style={{
                    width: "100%", padding: "11px 14px", borderRadius: 10,
                    border: `1.5px solid ${confirmed ? "#ef4444" : "#e5e7eb"}`,
                    fontFamily: mono, fontSize: 14, color: confirmed ? "#ef4444" : "#374151",
                    outline: "none", boxSizing: "border-box", letterSpacing: "0.08em",
                    background: confirmed ? "#fef2f2" : "#fff",
                    transition: "all 200ms",
                  }}
                  onKeyDown={e => e.key === "Enter" && confirmed && runWipe()}
                />

                <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                  <button onClick={onClose} style={{
                    padding: "10px 20px", borderRadius: 10, border: "1px solid #e5e7eb",
                    background: "transparent", cursor: "pointer", fontFamily: sans,
                    fontSize: 13, color: "#6b7280",
                  }}>
                    Annuler
                  </button>
                  <button
                    onClick={runWipe}
                    disabled={!confirmed}
                    style={{
                      display: "flex", alignItems: "center", gap: 8,
                      padding: "10px 24px", borderRadius: 10, border: "none",
                      background: confirmed ? "#ef4444" : "#fca5a5",
                      color: "#fff", cursor: confirmed ? "pointer" : "not-allowed",
                      fontFamily: mono, fontSize: 11, fontWeight: 800,
                      textTransform: "uppercase", letterSpacing: "0.1em",
                      transition: "background 200ms",
                    }}
                  >
                    <Trash2 size={13} />
                    Tout supprimer définitivement
                  </button>
                </div>
              </>
            )}

            {phase === "running" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: "20px 0" }}>
                <Loader2 size={48} className="animate-spin" style={{ color: "#ef4444" }} />
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: sans, fontSize: 16, fontWeight: 600, color: "#374151", marginBottom: 8 }}>
                    Formatage de la base de données…
                  </div>
                  <p style={{ fontFamily: sans, fontSize: 13, color: "#6b7280", margin: 0 }}>
                    Veuillez patienter pendant la suppression de toutes les ressources.
                  </p>
                </div>
              </div>
            )}

            {phase === "done" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, padding: "12px 0" }}>
                <div style={{
                  width: 56, height: 56, borderRadius: "50%",
                  background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Check size={26} style={{ color: "#16a34a" }} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: serif, fontSize: 22, color: "#111827", marginBottom: 6 }}>Base réinitialisée</div>
                  <div style={{ fontFamily: sans, fontSize: 13, color: "#6b7280" }}>
                    Toutes les données ont été supprimées. Vous allez être déconnecté.
                  </div>
                </div>
                <button
                  onClick={onDone}
                  style={{
                    padding: "11px 28px", borderRadius: 12,
                    background: "#111827", color: "#fff", border: "none",
                    cursor: "pointer", fontFamily: mono, fontSize: 11,
                    fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
                  }}
                >
                  Se déconnecter
                </button>
              </div>
            )}

            {phase === "error" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{
                  padding: "14px 18px", borderRadius: 10,
                  background: "#fef2f2", border: "1px solid #fecaca",
                  fontFamily: sans, fontSize: 13, color: "#b91c1c",
                }}>
                  <strong>Erreur lors de la suppression :</strong> {errorMsg}
                </div>
                <p style={{ fontFamily: sans, fontSize: 13, color: "#6b7280", margin: 0 }}>
                  Certaines données ont peut-être été supprimées. Rechargez l'application et recommencez si nécessaire.
                </p>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button onClick={onClose} style={{
                    padding: "10px 20px", borderRadius: 10, border: "1px solid #e5e7eb",
                    background: "transparent", cursor: "pointer", fontFamily: sans, fontSize: 13, color: "#6b7280",
                  }}>
                    Fermer
                  </button>
                  <button onClick={() => { setPhase("confirm"); setInput(""); setStepIdx(-1); setErrorMsg(null); }} style={{
                    padding: "10px 20px", borderRadius: 10, border: "none",
                    background: "#374151", color: "#fff", cursor: "pointer",
                    fontFamily: sans, fontSize: 13,
                  }}>
                    Réessayer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

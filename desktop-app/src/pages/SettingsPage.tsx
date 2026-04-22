import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import Switch from "@ui/Switch.jsx";
import Button from "@ui/Button.jsx";
import { triggerToast } from "@ui/Toast.jsx";
import {
  Bell, Globe, Lock, Palette, Moon, RefreshCw, Database,
  ChevronRight, Monitor, Keyboard, ArrowUpRight, Info,
} from "lucide-react";

/* ── Design Tokens ───────────────────────────────────────────────────── */
const T = {
  bg: "var(--background)",
  surface: "var(--surface)",
  elevated: "var(--elevated)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  muted2: "var(--text-muted2)",
  border: "var(--border)",
  borderStrong: "var(--border-strong)",
  primary: "var(--primary)",
};

const serif = `'Instrument Serif', 'Iowan Old Style', Georgia, serif`;
const sans = `'Inter', -apple-system, sans-serif`;
const mono = `'JetBrains Mono', ui-monospace, monospace`;

/* ── Setting row ─────────────────────────────────────────────────────── */
const SettingRow = ({
  label, description, children,
}: { label: string; description?: string; children: React.ReactNode }) => (
  <div style={{
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "16px 0", borderBottom: `1px solid ${T.border}`,
  }}>
    <div style={{ flex: 1, marginRight: 24 }}>
      <div style={{ fontFamily: sans, fontSize: 14, fontWeight: 600, color: T.ink }}>{label}</div>
      {description && (
        <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, marginTop: 3 }}>{description}</div>
      )}
    </div>
    {children}
  </div>
);

/* ── Section card ────────────────────────────────────────────────────── */
const SettingGroup = ({
  icon: Icon, title, children,
}: { icon: React.ComponentType<any>; title: string; children: React.ReactNode }) => (
  <div style={{
    background: T.surface, borderRadius: 20, border: `1px solid ${T.border}`,
    padding: "24px 28px", marginBottom: 20,
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
      <div style={{
        width: 32, height: 32, borderRadius: 10,
        background: "oklch(0.95 0.02 35)", color: T.primary,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={16} />
      </div>
      <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.16em", color: T.ink2 }}>
        {title}
      </div>
    </div>
    {children}
  </div>
);

/* ── Link row — navigates somewhere ─────────────────────────────────── */
const LinkRow = ({
  icon: Icon, label, description, badge, onClick,
}: {
  icon: React.ComponentType<any>; label: string; description?: string;
  badge?: string; onClick: () => void;
}) => (
  <button
    onClick={onClick}
    style={{
      width: "100%", display: "flex", alignItems: "center", gap: 16,
      padding: "18px 24px", background: T.surface,
      border: `1px solid ${T.border}`, borderRadius: 16,
      cursor: "pointer", textAlign: "left", transition: "all 200ms",
      marginBottom: 12,
    }}
    onMouseEnter={e => {
      (e.currentTarget as HTMLButtonElement).style.borderColor = T.borderStrong;
      (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 16px rgba(24,22,15,0.05)";
    }}
    onMouseLeave={e => {
      (e.currentTarget as HTMLButtonElement).style.borderColor = T.border;
      (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
    }}
  >
    <div style={{
      width: 40, height: 40, borderRadius: 12, flexShrink: 0,
      background: "oklch(0.95 0.02 35)", color: T.primary,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <Icon size={18} />
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ fontFamily: sans, fontSize: 14, fontWeight: 600, color: T.ink }}>{label}</div>
      {description && (
        <div style={{ fontFamily: sans, fontSize: 12, color: T.muted, marginTop: 3 }}>{description}</div>
      )}
    </div>
    {badge && (
      <span style={{
        fontFamily: mono, fontSize: 9, fontWeight: 700, textTransform: "uppercase",
        letterSpacing: "0.1em", color: T.primary,
        background: "oklch(0.95 0.02 35)", padding: "4px 8px", borderRadius: 6,
        marginRight: 8,
      }}>
        {badge}
      </span>
    )}
    <ChevronRight size={16} style={{ color: T.muted2, flexShrink: 0 }} />
  </button>
);

/* ── Main ────────────────────────────────────────────────────────────── */
export default function SettingsPage() {
  const navigate = useNavigate();

  const { isDark, toggle: toggleDark } = useTheme();
  const [notifTrainings, setNotifTrainings] = useState(true);
  const [notifReports, setNotifReports] = useState(false);
  const [notifSystem, setNotifSystem] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [compactMode, setCompactMode] = useState(false);

  const handleSave = () => triggerToast("Paramètres sauvegardés.", "success");
  const handleClearCache = () => triggerToast("Cache vidé avec succès.", "success");

  return (
    <div style={{ background: T.bg, margin: "-32px -36px", minHeight: "calc(100vh - 64px)" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 48px 80px" }}>

        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.24em", color: T.muted, marginBottom: 10 }}>
            Administration · Préférences
          </div>
          <h1 style={{ fontFamily: serif, fontSize: 52, lineHeight: 0.98, letterSpacing: "-0.015em", margin: "0 0 12px", fontWeight: 400, color: T.ink }}>
            Paramètres <span style={{ fontStyle: "italic", color: T.primary }}>système</span>
          </h1>
          <p style={{ fontFamily: sans, fontSize: 14, color: T.ink2, lineHeight: 1.55, maxWidth: 520 }}>
            Configuration de l'interface, des notifications, et des préférences utilisateur.
          </p>
        </div>

        {/* Notifications */}
        <SettingGroup icon={Bell} title="Notifications">
          <SettingRow label="Formations" description="Alertes sur les nouvelles formations et modifications de programme.">
            <Switch checked={notifTrainings} onCheckedChange={setNotifTrainings} />
          </SettingRow>
          <SettingRow label="Rapports" description="Réception des rapports hebdomadaires générés automatiquement.">
            <Switch checked={notifReports} onCheckedChange={setNotifReports} />
          </SettingRow>
          <SettingRow label="Système" description="Alertes de maintenance et mises à jour de l'application.">
            <Switch checked={notifSystem} onCheckedChange={setNotifSystem} />
          </SettingRow>
        </SettingGroup>

        {/* Appearance */}
        <SettingGroup icon={Monitor} title="Apparence">
          <SettingRow label="Mode sombre" description="Bascule entre le thème clair et sombre.">
            <Switch checked={isDark} onCheckedChange={toggleDark} />
          </SettingRow>
          <SettingRow label="Mode compact" description="Réduit la densité d'affichage des tableaux et des listes.">
            <Switch checked={compactMode} onCheckedChange={setCompactMode} />
          </SettingRow>
        </SettingGroup>

        {/* Data */}
        <SettingGroup icon={Database} title="Données">
          <SettingRow label="Actualisation automatique" description="Rafraîchit les données toutes les 5 minutes en arrière-plan.">
            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
          </SettingRow>
          <SettingRow label="Vider le cache local" description="Supprime les données mises en cache — les données seront rechargées depuis le serveur.">
            <Button variant="secondary" size="sm" leftIcon={<RefreshCw size={13} />} onClick={handleClearCache}>
              Vider
            </Button>
          </SettingRow>
        </SettingGroup>

        {/* Save */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 48 }}>
          <Button variant="primary" onClick={handleSave}>
            Sauvegarder les préférences
          </Button>
        </div>

        {/* Developer section */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: T.muted2, marginBottom: 16 }}>
            Développement
          </div>
          <LinkRow
            icon={Palette}
            label="Bibliothèque UI"
            description="Catalogue interactif de tous les composants, tokens de design, typographie et primitives."
            badge="Dev"
            onClick={() => navigate("/ui-tweaks")}
          />
          <LinkRow
            icon={Keyboard}
            label="Raccourcis clavier"
            description="Référence complète des raccourcis disponibles dans l'application."
            onClick={() => triggerToast("Bientôt disponible.", "info")}
          />
        </div>

        {/* App info */}
        <div style={{
          marginTop: 40, padding: "20px 24px",
          background: T.elevated, borderRadius: 14,
          border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 12,
        }}>
          <Info size={16} style={{ color: T.muted2, flexShrink: 0 }} />
          <div style={{ fontFamily: mono, fontSize: 11, color: T.muted, lineHeight: 1.5 }}>
            <span style={{ color: T.ink2, fontWeight: 700 }}>Hify Admin</span>
            {"  ·  "}Version 1.0.0{"  ·  "}Direction Générale de la Formation Professionnelle
          </div>
        </div>

      </div>
    </div>
  );
}

import React, { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle, Trash2, Loader2, Check, X,
  LayoutDashboard, Clapperboard, RefreshCw,
  Globe, ChevronRight, Server, Wallet, Languages,
  Download, Upload, LogIn, ScrollText, EyeOff,
  Lock, Eye, BookOpen,
} from "lucide-react";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Button } from "../../components/ui/Button";
import { useAuthStore } from "../../store/auth";
import { useSettingsStore, type SessionMode } from "../../store/settings";
import { useNotesStore } from "../../store/notes";
import { mono } from "../../lib/tokens";
import { useTranslation } from "l_i18n";

// ─── Fetch helper ─────────────────────────────────────────────────────────────

const BASE = "http://localhost:3011";

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (res.status === 204) return {} as T;
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

// ─── Primitives ───────────────────────────────────────────────────────────────

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center gap-3">
    <span className="text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-[var(--text-muted)] whitespace-nowrap">
      {children}
    </span>
    <div className="flex-1 h-px bg-[var(--border)]" />
  </div>
);

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void }> = ({ checked, onChange }) => (
  <button
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-all duration-200 focus:outline-none ${
      checked ? "bg-[var(--accent-crimson)]" : "bg-[var(--bg-elevated)] border border-[var(--border)]"
    }`}
  >
    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
      checked ? "left-[22px]" : "left-0.5"
    }`} />
  </button>
);

const SegmentedPick: React.FC<{
  value: string;
  options: { val: string; label: string; icon?: React.ReactNode }[];
  onChange: (v: string) => void;
}> = ({ value, options, onChange }) => (
  <div className="flex bg-[var(--bg-elevated)] p-1 rounded-[14px] border border-[var(--border)] gap-1">
    {options.map(({ val, label, icon }) => (
      <button
        key={val}
        onClick={() => onChange(val)}
        className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all duration-200 ${
          value === val
            ? "bg-[var(--accent-crimson)] text-white"
            : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
        }`}
      >
        {icon}
        {label}
      </button>
    ))}
  </div>
);

const SettingRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  description: string;
  action: React.ReactNode;
  noBorder?: boolean;
}> = ({ icon, label, description, action, noBorder }) => (
  <div className={`flex items-center justify-between gap-6 p-5 ${noBorder ? "" : "border-b border-[var(--border)]"}`}>
    <div className="flex items-center gap-4">
      <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] flex-shrink-0">
        {icon}
      </div>
      <Stack gap={2}>
        <Heading level={4}>{label}</Heading>
        <Text variant="muted">{description}</Text>
      </Stack>
    </div>
    <div className="flex-shrink-0">{action}</div>
  </div>
);

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const navigate  = useNavigate();
  const logout    = useAuthStore(s => s.logout);
  const user      = useAuthStore(s => s.user);
  const { landingPage, autoRefresh, language: storeLanguage, sessionMode, blurMoney,
          setLandingPage, setAutoRefresh, setLanguage: setStoreLanguage, setSessionMode, setBlurMoney } = useSettingsStore();
  const { t, changeLanguage, lang: currentLang } = useTranslation("settings");

  const [wipeOpen,          setWipeOpen]          = useState(false);
  const [importing,         setImporting]         = useState(false);
  const [exporting,         setExporting]         = useState(false);
  const [importDone,        setImportDone]        = useState(false);
  const [importErr,         setImportErr]         = useState<string | null>(null);
  const [exportAdminOpen,    setExportAdminOpen]    = useState(false);
  const [exportPassphraseOpen, setExportPassphraseOpen] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  async function handleExport(passphrase: string) {
    setExporting(true);
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`${BASE}/api/system/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ passphrase }),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      const { data } = await res.json();
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: "application/octet-stream" });
      const url  = URL.createObjectURL(blob);
      const date = new Date().toISOString().slice(0, 10);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `hify-backup-${date}.hbk`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  async function handleOpenDocs() {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("open_docs");
    } catch (e) {
      console.error("Failed to open docs", e);
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setPendingImportFile(file);
  }

  async function handleImport(file: File, passphrase: string) {
    setImportErr(null);
    setImportDone(false);
    setImporting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const data = btoa(binary);
      const token = useAuthStore.getState().token;
      const res = await fetch(`${BASE}/api/system/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ passphrase, data }),
      });
      if (res.status === 204) { setImportDone(true); return; }
      const msg = await res.text().catch(() => `HTTP ${res.status}`);
      throw new Error(msg || `HTTP ${res.status}`);
    } catch (err) {
      setImportErr(err instanceof Error ? err.message : t("restoreBackup"));
    } finally {
      setImporting(false);
    }
  }

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">

        {/* ── Pinned header ─────────────────────────────────────────────── */}
        <header className="flex-none">
          <Heading level={1}>
            {t("systemSettings").split(" ")[0]} <span className="text-[var(--accent-crimson)]">{t("systemSettings").split(" ")[1]}</span>
          </Heading>
        </header>

        {/* ── Scrollable body ───────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          <Stack gap={32}>

            {/* ── Navigation ────────────────────────────────────────────── */}
            <Stack gap={16}>
              <SectionLabel>{t("navigation")}</SectionLabel>
              <Card variant="normal">
                <SettingRow
                  noBorder
                  icon={<Clapperboard size={16} />}
                  label={t("homePage")}
                  description={t("homePageDesc")}
                  action={
                    <SegmentedPick
                      value={landingPage}
                      onChange={v => setLandingPage(v as "hub" | "dashboard")}
                      options={[
                        { val: "hub",       label: t("landingHub"),       icon: <Clapperboard size={11} /> },
                        { val: "dashboard", label: t("landingDashboard"), icon: <LayoutDashboard size={11} /> },
                      ]}
                    />
                  }
                />
              </Card>
            </Stack>

            {/* ── Données & Langue ──────────────────────────────────────── */}
            <Stack gap={16}>
              <SectionLabel>{t("preferences")}</SectionLabel>
              <Card variant="normal">
                <SettingRow
                  icon={<RefreshCw size={16} />}
                  label={t("autoRefresh")}
                  description={t("autoRefreshDesc")}
                  action={<Toggle checked={autoRefresh} onChange={setAutoRefresh} />}
                />
                <SettingRow
                  icon={<Languages size={16} />}
                  label={t("interfaceLanguage")}
                  description={t("langWarning")}
                  action={
                    <SegmentedPick
                      value={currentLang}
                      onChange={v => {
                        const l = v as "fr" | "en";
                        setStoreLanguage(l);
                        changeLanguage(l);
                      }}
                      options={[
                        { val: "fr", label: t("languageFrench") },
                        { val: "en", label: t("languageEnglish")  },
                      ]}
                    />
                  }
                />
                <SettingRow
                  icon={<LogIn size={16} />}
                  label={t("sessionMode")}
                  description={t("sessionModeDesc")}
                  action={
                    <SegmentedPick
                      value={sessionMode}
                      onChange={v => setSessionMode(v as SessionMode)}
                      options={[
                        { val: "each-launch",  label: t("sessionEachLaunch") },
                        { val: "once-per-day", label: t("sessionOncePerDay") },
                      ]}
                    />
                  }
                />
                <SettingRow
                  noBorder
                  icon={<EyeOff size={16} />}
                  label={t("blurMoney")}
                  description={t("blurMoneyDesc")}
                  action={<Toggle checked={blurMoney} onChange={setBlurMoney} />}
                />
              </Card>
            </Stack>

            {/* ── Infrastructure ────────────────────────────────────────── */}
            <Stack gap={16}>
              <SectionLabel>{t("infrastructure")}</SectionLabel>
              <Card variant="normal">
                <SettingRow
                  icon={<Globe size={16} />}
                  label={t("webPortal")}
                  description={t("webPortalDesc")}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      rightIcon={<ChevronRight size={14} />}
                      onClick={() => navigate("/settings/webapp")}
                    >
                      {t("manage")}
                    </Button>
                  }
                />
                <SettingRow
                  icon={<Wallet size={16} />}
                  label={t("budgetProfiles")}
                  description={t("budgetProfilesDesc")}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      rightIcon={<ChevronRight size={14} />}
                      onClick={() => navigate("/settings/budget-profiles")}
                    >
                      {t("configure")}
                    </Button>
                  }
                />
                <SettingRow
                  noBorder
                  icon={<ScrollText size={16} />}
                  label={t("systemLogsNav")}
                  description={t("systemLogsNavDesc")}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      rightIcon={<ChevronRight size={14} />}
                      onClick={() => navigate("/settings/logs")}
                    >
                      View
                    </Button>
                  }
                />
              </Card>
            </Stack>

            {/* ── Aide ──────────────────────────────────────────────────── */}
            <Stack gap={16}>
              <SectionLabel>{t("help")}</SectionLabel>
              <Card variant="normal">
                <SettingRow
                  noBorder
                  icon={<BookOpen size={16} />}
                  label={t("userGuide")}
                  description={t("userGuideDesc")}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<BookOpen size={13} />}
                      onClick={handleOpenDocs}
                    >
                      {t("openGuide")}
                    </Button>
                  }
                />
              </Card>
            </Stack>

            {/* ── Compte ────────────────────────────────────────────────── */}
            {user && (
              <Stack gap={16}>
                <SectionLabel>{t("account")}</SectionLabel>
                <Card variant="normal">
                  <SettingRow
                    noBorder
                    icon={<Server size={16} />}
                    label={user.username}
                    description={user.role === "admin" ? t("roleAdmin") : t("roleManager")}
                    action={
                      <Button variant="danger" size="sm" onClick={() => { logout(); navigate("/login"); }}>
                        {t("logout")}
                      </Button>
                    }
                  />
                </Card>
              </Stack>
            )}

            {/* ── Sauvegarde & Restauration ─────────────────────────────── */}
            <Stack gap={16}>
              <SectionLabel>{t("backupRestore")}</SectionLabel>
              <Card variant="normal">
                <SettingRow
                  icon={<Download size={16} />}
                  label={t("exportDb")}
                  description={t("exportDbDesc")}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                      onClick={() => setExportAdminOpen(true)}
                      disabled={exporting}
                    >
                      {exporting ? t("exporting") : t("export")}
                    </Button>
                  }
                />
                <SettingRow
                  noBorder
                  icon={<Upload size={16} />}
                  label={t("restoreBackup")}
                  description={t("restoreBackupDesc")}
                  action={
                    <div className="flex items-center gap-3">
                      {importDone && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-green-600">
                          <Check size={12} /> {t("restored")}
                        </span>
                      )}
                      {importErr && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-red-500" title={importErr}>
                          <AlertTriangle size={12} /> {importErr}
                        </span>
                      )}
                      <input
                        ref={importRef}
                        type="file"
                        accept=".hbk"
                        className="hidden"
                        onChange={handleFileSelected}
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={importing ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                        onClick={() => { setImportDone(false); setImportErr(null); importRef.current?.click(); }}
                        disabled={importing}
                      >
                        {importing ? t("restoring") : t("restore")}
                      </Button>
                    </div>
                  }
                />
              </Card>
            </Stack>

            {/* ── Zone dangereuse ───────────────────────────────────────── */}
            <Stack gap={16}>
              <SectionLabel>{t("dangerousZone")}</SectionLabel>
              <div style={{
                borderRadius: "var(--radius-main)",
                background: "#fef2f2",
                border: "1.5px solid #fecaca",
                padding: "24px 28px",
              }}>
                <Stack gap={12}>
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} style={{ color: "#ef4444" }} />
                    <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: "#ef4444" }}>
                      {t("irreversibleAction")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <Stack gap={4}>
                      <Heading level={4} className="text-[#991b1b]">{t("resetDb")}</Heading>
                      <Text variant="muted" className="text-[#b91c1c]">
                        {t("resetDbDesc").split("**")[0]}<strong>{t("resetDbDesc").split("**")[1]}</strong>{t("resetDbDesc").split("**")[2]}<strong>{t("resetDbDesc").split("**")[3]}</strong>.
                      </Text>
                    </Stack>
                    <Button
                      variant="danger"
                      size="md"
                      leftIcon={<Trash2 size={14} />}
                      onClick={() => setWipeOpen(true)}
                      className="flex-shrink-0"
                    >
                      {t("deleteAll")}
                    </Button>
                  </div>
                </Stack>
              </div>
            </Stack>

            {/* ── Footer ────────────────────────────────────────────────── */}
            <div className="border-t border-[var(--border)] pt-8 pb-6">
              {/* reserved for future footer content */}
            </div>

          </Stack>
        </div>
      </Stack>

      {wipeOpen && (
        <WipeModal
          onClose={() => setWipeOpen(false)}
          onDone={() => { logout(); navigate("/login"); }}
        />
      )}
      {exportAdminOpen && (
        <AdminPasswordModal
          onClose={() => setExportAdminOpen(false)}
          onSuccess={() => { setExportAdminOpen(false); setExportPassphraseOpen(true); }}
        />
      )}
      {exportPassphraseOpen && (
        <PassphraseModal
          title={t("export")}
          description="Set a passphrase to encrypt the backup. You will need it to restore."
          confirmLabel={exporting ? t("exporting") : t("export")}
          loading={exporting}
          onClose={() => setExportPassphraseOpen(false)}
          onConfirm={p => { setExportPassphraseOpen(false); handleExport(p); }}
        />
      )}
      {pendingImportFile && (
        <PassphraseModal
          title={t("restore")}
          description="Enter the passphrase used when this backup was exported."
          confirmLabel={importing ? t("restoring") : t("restore")}
          loading={importing}
          onClose={() => setPendingImportFile(null)}
          onConfirm={p => { const f = pendingImportFile; setPendingImportFile(null); handleImport(f, p); }}
        />
      )}
    </PageWrapper>
  );
}

// ─── Admin password modal ─────────────────────────────────────────────────────

const AdminPasswordModal: React.FC<{
  onClose: () => void;
  onSuccess: () => void;
}> = ({ onClose, onSuccess }) => {
  const [value,   setValue]   = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  async function handleConfirm() {
    if (!value.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`${BASE}/api/auth/verify-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ password: value.trim() }),
      });
      if (res.status === 204) { onSuccess(); return; }
      setError("Incorrect password");
    } catch {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} />
      <div style={{ position: "fixed", inset: 0, zIndex: 51, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ width: "min(440px, 100%)", background: "#fff", borderRadius: 20, boxShadow: "0 24px 80px rgba(0,0,0,0.2)", overflow: "hidden" }}>
          <div style={{ padding: "24px 28px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Lock size={16} style={{ color: "#6b7280" }} />
              <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 15, fontWeight: 700, color: "#111827" }}>Confirm identity</span>
            </div>
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #e5e7eb", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280" }}>
              <X size={14} />
            </button>
          </div>
          <div style={{ padding: "24px 28px 28px" }}>
            <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280", margin: "0 0 20px", lineHeight: 1.6 }}>
              Enter the admin password to authorize this export.
            </p>
            <div style={{ position: "relative" }}>
              <input
                type={visible ? "text" : "password"}
                value={value}
                onChange={e => { setValue(e.target.value); setError(null); }}
                onKeyDown={e => e.key === "Enter" && handleConfirm()}
                placeholder="Admin password"
                autoFocus
                style={{ width: "100%", padding: "10px 40px 10px 12px", borderRadius: 10, border: `1.5px solid ${error ? "#ef4444" : "#e5e7eb"}`, fontFamily: "Manrope, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box", color: "#111827" }}
              />
              <button type="button" onClick={() => setVisible(v => !v)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 0, display: "flex" }}>
                {visible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {error && (
              <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#ef4444", margin: "8px 0 0" }}>{error}</p>
            )}
            <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button
                variant="primary"
                leftIcon={loading ? <Loader2 size={13} className="animate-spin" /> : <Lock size={13} />}
                disabled={!value.trim() || loading}
                onClick={handleConfirm}
              >
                {loading ? "Verifying…" : "Continue"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

// ─── Passphrase modal ─────────────────────────────────────────────────────────

const PassphraseModal: React.FC<{
  title: string;
  description: string;
  confirmLabel: string;
  loading: boolean;
  onClose: () => void;
  onConfirm: (passphrase: string) => void;
}> = ({ title, description, confirmLabel, loading, onClose, onConfirm }) => {
  const [value, setValue] = useState("");
  const [visible, setVisible] = useState(false);

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} />
      <div style={{ position: "fixed", inset: 0, zIndex: 51, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ width: "min(440px, 100%)", background: "#fff", borderRadius: 20, boxShadow: "0 24px 80px rgba(0,0,0,0.2)", overflow: "hidden" }}>
          <div style={{ padding: "24px 28px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Lock size={16} style={{ color: "#6b7280" }} />
              <span style={{ fontFamily: "Manrope, sans-serif", fontSize: 15, fontWeight: 700, color: "#111827" }}>{title}</span>
            </div>
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: "1px solid #e5e7eb", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280" }}>
              <X size={14} />
            </button>
          </div>
          <div style={{ padding: "24px 28px 28px" }}>
            <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280", margin: "0 0 20px", lineHeight: 1.6 }}>{description}</p>
            <div style={{ position: "relative" }}>
              <input
                type={visible ? "text" : "password"}
                value={value}
                onChange={e => setValue(e.target.value)}
                onKeyDown={e => e.key === "Enter" && value.trim() && onConfirm(value.trim())}
                placeholder="Passphrase"
                autoFocus
                style={{ width: "100%", padding: "10px 40px 10px 12px", borderRadius: 10, border: "1.5px solid #e5e7eb", fontFamily: "Manrope, sans-serif", fontSize: 14, outline: "none", boxSizing: "border-box", color: "#111827" }}
              />
              <button
                type="button"
                onClick={() => setVisible(v => !v)}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 0, display: "flex" }}
              >
                {visible ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button
                variant="primary"
                leftIcon={loading ? <Loader2 size={13} className="animate-spin" /> : <Lock size={13} />}
                disabled={!value.trim() || loading}
                onClick={() => onConfirm(value.trim())}
              >
                {confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

// ─── Wipe modal ───────────────────────────────────────────────────────────────

type WipePhase = "confirm" | "running" | "done" | "error";

const WipeModal: React.FC<{ onClose: () => void; onDone: () => void }> = ({ onClose, onDone }) => {
  const { t } = useTranslation("settings");
  const qc = useQueryClient();
  const [phase, setPhase]     = useState<WipePhase>("confirm");
  const [input, setInput]     = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const PHRASE    = "SUPPRIMER";
  const confirmed = input.trim() === PHRASE;

  async function runWipe() {
    setPhase("running");
    try {
      await apiFetch("/api/system/wipe", { method: "POST" });
      useNotesStore.setState({ notes: [] });
      qc.clear();
      setPhase("done");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : t("error"));
      setPhase("error");
    }
  }

  return (
    <>
      <div
        onClick={phase === "confirm" ? onClose : undefined}
        style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
      />
      <div style={{ position: "fixed", inset: 0, zIndex: 51, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ width: "min(520px, 100%)", background: "#fff", borderRadius: 24, boxShadow: "0 24px 80px rgba(0,0,0,0.2)", overflow: "hidden" }}>

          {/* Header */}
          <div style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)", padding: "28px 32px", display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <AlertTriangle size={20} style={{ color: "#fff" }} />
                <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: "rgba(255,255,255,0.8)" }}>
                  {t("irreversibleAction")}
                </span>
              </div>
              <h2 style={{ fontFamily: "Georgia, serif", fontSize: 28, fontWeight: 400, margin: 0, color: "#fff" }}>
                {t("wipeConfirmTitle")}
              </h2>
            </div>
            {phase === "confirm" && (
              <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 8, border: "1px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.15)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                <X size={16} />
              </button>
            )}
          </div>

          {/* Body */}
          <div style={{ padding: "28px 32px 32px" }}>
            {phase === "confirm" && (
              <>
                <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 14, color: "#374151", lineHeight: 1.6, margin: "0 0 24px" }}>
                  {t("wipeConfirmBody").split("**")[0]}<strong>{t("wipeConfirmBody").split("**")[1]}</strong>{t("wipeConfirmBody").split("**")[2]}
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 28 }}>
                  {t("wipeDataList").split(", ").map(item => (
                    <div key={item} style={{ display: "flex", alignItems: "center", gap: 7, fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280" }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#ef4444", flexShrink: 0 }} />
                      {item}
                    </div>
                  ))}
                </div>
                <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280", margin: "0 0 16px" }}>
                  {t("wipeTypePhrase").replace("{phrase}", "")}<strong style={{ color: "#ef4444", fontFamily: mono }}>{PHRASE}</strong> :
                </p>
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={PHRASE}
                  autoFocus
                  onKeyDown={e => e.key === "Enter" && confirmed && runWipe()}
                  style={{
                    width: "100%", padding: "11px 14px", borderRadius: 10,
                    border: `1.5px solid ${confirmed ? "#ef4444" : "#e5e7eb"}`,
                    fontFamily: mono, fontSize: 14, color: confirmed ? "#ef4444" : "#374151",
                    outline: "none", boxSizing: "border-box", letterSpacing: "0.08em",
                    background: confirmed ? "#fef2f2" : "#fff", transition: "all 200ms",
                  }}
                />
                <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                  <Button variant="secondary" onClick={onClose}>{t("cancel")}</Button>
                  <Button variant="danger" leftIcon={<Trash2 size={13} />} disabled={!confirmed} onClick={runWipe}>
                    {t("deletePermanently")}
                  </Button>
                </div>
              </>
            )}

            {phase === "running" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: "20px 0" }}>
                <Loader2 size={48} className="animate-spin" style={{ color: "#ef4444" }} />
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 16, fontWeight: 600, color: "#374151", marginBottom: 8 }}>
                    {t("wipingDb")}
                  </div>
                  <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280", margin: 0 }}>
                    {t("pleaseWaitWipe")}
                  </p>
                </div>
              </div>
            )}

            {phase === "done" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, padding: "12px 0" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Check size={26} style={{ color: "#16a34a" }} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: "#111827", marginBottom: 6 }}>{t("baseReset")}</div>
                  <div style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280" }}>
                    {t("wipeDoneDesc")}
                  </div>
                </div>
                <Button variant="primary" onClick={onDone}>{t("logout")}</Button>
              </div>
            )}

            {phase === "error" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ padding: "14px 18px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#b91c1c" }}>
                  <strong>{t("wipeError")}</strong> {errorMsg}
                </div>
                <p style={{ fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#6b7280", margin: 0 }}>
                  {t("wipeErrorHint")}
                </p>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <Button variant="secondary" onClick={onClose}>{t("close")}</Button>
                  <Button variant="secondary" onClick={() => { setPhase("confirm"); setInput(""); setErrorMsg(null); }}>{t("retry")}</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

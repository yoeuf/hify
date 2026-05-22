import React, { useState, useMemo, useRef, useEffect } from "react";
import { normalize } from "../../utils/normalize";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Search, Building2, Trash2, Loader2, UserCheck, UserX,
  X, ShieldCheck, Lock, Eye, EyeOff, AlertCircle, ShieldAlert,
  Copy, Check, Plus, ChevronLeft, KeyRound,
} from "lucide-react";
import { useTranslation } from "l_i18n";
import { PageWrapper } from "../../components/layout/PageWrapper";
import { Stack } from "../../components/layout/Stack";
import { FormGroup } from "../../components/layout/FormGroup";
import { Heading, Text } from "../../components/ui/Typography";
import { Card } from "../../components/ui/StandardCard";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { SearchableSelect } from "../../components/ui/SearchableSelect";
import { Badge } from "../../components/ui/Badge";
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "../../components/ui/Table";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import { useAuthStore } from "../../store/auth";
import { api } from "../../lib/api";
import { mono } from "../../lib/tokens";

// ─── Types & API ──────────────────────────────────────────────────────────────

interface WebUser {
  id: number;
  username: string;
  password_plain: string;
  department_id: number;
  is_active: boolean;
  created_at: string | null;
}

const BASE = "http://localhost:3011";

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (res.status === 204) return {} as T;
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json();
}

const webUsersApi = {
  list:   ()                                                                           => apiFetch<WebUser[]>("/api/web-users"),
  create: (data: { username: string; password: string; department_id: number })        => apiFetch<WebUser>("/api/web-users", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: { username?: string; password?: string; department_id?: number; is_active?: boolean }) =>
    apiFetch<WebUser>(`/api/web-users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => apiFetch<void>(`/api/web-users/${id}`, { method: "DELETE" }),
};

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ManageWebApp() {
  const navigate     = useNavigate();
  const queryClient  = useQueryClient();
  const currentUser  = useAuthStore(s => s.user);
  const { t } = useTranslation("settings");

  const [search,              setSearch]              = useState("");
  const [deleteTarget,        setDeleteTarget]        = useState<WebUser | null>(null);
  const [isDeleting,          setIsDeleting]          = useState(false);
  const [showCreate,          setShowCreate]          = useState(false);
  const [adminVerified,       setAdminVerified]       = useState(false);
  const [verifyReason,        setVerifyReason]        = useState<"reveal" | "delete">("reveal");
  const [showVerifyModal,     setShowVerifyModal]     = useState(false);
  const [showChangePassword,  setShowChangePassword]  = useState(false);

  const { data: users = [], isLoading } = useQuery({ queryKey: ["web-users"], queryFn: webUsersApi.list });
  const { data: departments = [] }      = useQuery({ queryKey: ["departments"], queryFn: api.departments.list });

  const deptMap = useMemo(() => {
    const m = new Map<number, string>();
    departments.forEach(d => d.id != null && m.set(d.id, d.name));
    return m;
  }, [departments]);

  const managerUsers = useMemo(() => users.filter(u => u.username !== "admin"), [users]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return managerUsers;
    const q = normalize(search);
    return managerUsers.filter(u =>
      normalize(u.username).includes(q) ||
      normalize(deptMap.get(u.department_id) || "").includes(q)
    );
  }, [managerUsers, search, deptMap]);

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => webUsersApi.update(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["web-users"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: webUsersApi.delete,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["web-users"] }); setDeleteTarget(null); },
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try { await deleteMutation.mutateAsync(deleteTarget.id); } finally { setIsDeleting(false); }
  };

  const requestDelete = (user: WebUser) => {
    setDeleteTarget(user);
    if (!adminVerified) { setVerifyReason("delete"); setShowVerifyModal(true); }
  };

  const activeCount   = managerUsers.filter(u => u.is_active).length;
  const inactiveCount = managerUsers.length - activeCount;

  return (
    <PageWrapper locked={true}>
      <Stack gap={40} className="flex-1 overflow-hidden">

        {/* ── Pinned header ─────────────────────────────────────────────── */}
        <header className="flex-none">
          <div className="flex items-end justify-between">
            <Heading level={1}>
              {t("webPortalTitle").split(" ")[0]} {t("webPortalTitle").split(" ")[1]} <span className="text-[var(--accent-crimson)]">{t("webPortalTitle").split(" ")[2]}</span>
            </Heading>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ChevronLeft size={14} />}
              onClick={() => navigate("/settings")}
              className="mb-3"
            >
              {t("navigation")}
            </Button>
          </div>
        </header>

        {/* ── Scrollable body ───────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
          <Stack gap={24}>

            {/* ── Admin Account ────────────────────────────────────────── */}
            <Card variant="normal">
              <Card.Content>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[var(--primary-soft)] text-[var(--accent-crimson)] flex items-center justify-center flex-shrink-0">
                      <KeyRound size={18} />
                    </div>
                    <Stack gap={2}>
                      <Text weight={600}>{t("adminAccount")}</Text>
                      <Text variant="muted" className="text-[12px]">{t("adminAccountDesc")}</Text>
                    </Stack>
                  </div>
                  <Button
                    variant="secondary"
                    leftIcon={<KeyRound size={14} />}
                    onClick={() => setShowChangePassword(true)}
                  >
                    {t("changePassword")}
                  </Button>
                </div>
              </Card.Content>
            </Card>

            {/* ── Stats ────────────────────────────────────────────────── */}
            <div className="grid grid-cols-3 gap-6">
              {[
                { label: t("totalAccounts"),  value: managerUsers.length, color: "text-[var(--text-main)]"  },
                { label: t("active"),         value: activeCount,         color: "text-[var(--color-ok)]"   },
                { label: t("inactive"),       value: inactiveCount,       color: "text-[var(--text-muted)]" },
              ].map(({ label, value, color }) => (
                <Card key={label} variant="magic">
                  <Card.Content>
                    <Stack gap={8}>
                      <Text variant="small">{label}</Text>
                      <p className={`text-2xl font-bold tracking-tight font-mono ${color}`}>{value}</p>
                    </Stack>
                  </Card.Content>
                </Card>
              ))}
            </div>

            {/* ── Toolbar ──────────────────────────────────────────────── */}
            <Card variant="normal">
              <Card.Content>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                    <Input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder={t("searchPlaceholderWeb")}
                      className="pl-10"
                    />
                  </div>
                  {adminVerified && (
                    <Badge variant="success" className="w-auto px-3 whitespace-nowrap">
                      {t("unlockedPasswords")}
                    </Badge>
                  )}
                  <Button
                    variant="primary"
                    leftIcon={<Plus size={16} />}
                    onClick={() => setShowCreate(true)}
                  >
                    {t("newAccount")}
                  </Button>
                </div>
              </Card.Content>
            </Card>

            {/* ── Table ────────────────────────────────────────────────── */}
            {isLoading ? (
              <Card variant="normal">
                <Card.Content className="p-10">
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 size={32} className="animate-spin text-[var(--accent-crimson)]" />
                    <Text variant="muted">{t("loadingAccounts")}</Text>
                  </div>
                </Card.Content>
              </Card>
            ) : filteredUsers.length === 0 ? (
              <Card variant="normal">
                <Card.Content className="p-16">
                  <div className="flex flex-col items-center gap-4 text-center">
                    <ShieldCheck size={40} className="text-[var(--text-muted)] opacity-55" />
                    <Stack gap={4}>
                      <Heading level={3}>{t("noAccountFound")}</Heading>
                      <Text variant="muted">{t("adjustSearch")}</Text>
                    </Stack>
                  </div>
                </Card.Content>
              </Card>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("username")}</TableHead>
                    <TableHead>{t("department")}</TableHead>
                    <TableHead>
                      <div className="flex items-center gap-2">
                        {t("password")}
                        {adminVerified && (
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase bg-[var(--color-ok-soft)] text-[var(--color-ok)]">
                            Unlocked
                          </span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead>{t("createdAt")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map(u => (
                    <UserRow
                      key={u.id}
                      user={u}
                      deptName={deptMap.get(u.department_id) || `Dept #${u.department_id}`}
                      adminVerified={adminVerified}
                      onNeedVerify={() => { setVerifyReason("reveal"); setShowVerifyModal(true); }}
                      onToggle={() => toggleMutation.mutate({ id: u.id, is_active: !u.is_active })}
                      onDelete={() => requestDelete(u)}
                      toggling={toggleMutation.isPending && toggleMutation.variables?.id === u.id}
                    />
                  ))}
                </TableBody>
              </Table>
            )}

          </Stack>
        </div>
      </Stack>

      {/* ── Delete dialog ─────────────────────────────────────────────────── */}
      <DeleteConfirmDialog
        open={!!deleteTarget && adminVerified}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t("deleteAccountTitle")}
        description={t("deleteAccountDesc").replace("{name}", deleteTarget?.username || "")}
        confirmLabel={t("deleteAccountTitle")}
        loading={isDeleting}
        requirePassword={false}
      />

      {/* ── Verify modal ──────────────────────────────────────────────────── */}
      {showVerifyModal && (
        <VerifyAdminModal
          adminUsername={currentUser?.username || "admin"}
          onClose={() => { setShowVerifyModal(false); if (verifyReason === "delete") setDeleteTarget(null); }}
          onVerified={() => { setAdminVerified(true); setShowVerifyModal(false); }}
        />
      )}

      {/* ── Change admin password modal ───────────────────────────────────── */}
      {showChangePassword && (
        <ChangeAdminPasswordModal
          adminUsername={currentUser?.username || "admin"}
          onClose={() => setShowChangePassword(false)}
        />
      )}

      {/* ── Create modal ──────────────────────────────────────────────────── */}
      {showCreate && (
        <CreateAccountModal
          departments={departments.filter(d => d.id != null) as { id: number; name: string }[]}
          existingDeptIds={users.map(u => u.department_id)}
          onClose={() => setShowCreate(false)}
          onCreate={async (data) => {
            await webUsersApi.create(data);
            queryClient.invalidateQueries({ queryKey: ["web-users"] });
            setShowCreate(false);
          }}
        />
      )}
    </PageWrapper>
  );
}

// ─── UserRow ──────────────────────────────────────────────────────────────────

function UserRow({
  user, deptName, adminVerified, onNeedVerify, onToggle, onDelete, toggling,
}: {
  user: WebUser;
  deptName: string;
  adminVerified: boolean;
  onNeedVerify: () => void;
  onToggle: () => void;
  onDelete: () => void;
  toggling: boolean;
}) {
  const { t } = useTranslation("settings");
  const [revealed, setRevealed] = useState(false);
  const [copied,   setCopied]   = useState(false);

  const handleEyeClick = () => {
    if (!adminVerified) { onNeedVerify(); return; }
    setRevealed(v => !v);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(user.password_plain);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const createdDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString(t("interfaceLanguage") === "English" ? "en-US" : "fr-FR", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

  return (
    <TableRow>
      {/* User */}
      <TableCell>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-mono font-bold text-sm flex-shrink-0 ${
            user.is_active
              ? "bg-[var(--color-ok-soft)] text-[var(--color-ok)]"
              : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
          }`}>
            {user.username.charAt(0).toUpperCase()}
          </div>
          <Stack gap={2}>
            <Text weight={600}>{user.username}</Text>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">ID {user.id}</span>
          </Stack>
        </div>
      </TableCell>

      {/* Department */}
      <TableCell>
        <div className="flex items-center gap-2">
          <Building2 size={13} className="text-[var(--text-muted)]" />
          <Text>{deptName}</Text>
        </div>
      </TableCell>

      {/* Password */}
      <TableCell>
        <div className="flex items-center gap-2">
          <span className={`font-mono text-[13px] min-w-[80px] ${revealed ? "text-[var(--text-main)]" : "text-[var(--text-muted)] tracking-widest"}`}>
            {revealed ? user.password_plain : "••••••"}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleEyeClick}
            title={adminVerified ? (revealed ? t("hide") : t("reveal")) : t("verifyRequired")}
          >
            {adminVerified
              ? (revealed ? <EyeOff size={13} /> : <Eye size={13} />)
              : <Lock size={13} />}
          </Button>
          {revealed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              title={t("copyPassword")}
              className={copied ? "text-[var(--color-ok)]" : ""}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </Button>
          )}
        </div>
      </TableCell>

      {/* Status toggle */}
      <TableCell>
        <button
          onClick={onToggle}
          disabled={toggling}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider transition-all duration-200 ${
            user.is_active
              ? "border-[var(--color-ok)] bg-[var(--color-ok-soft)] text-[var(--color-ok)] hover:opacity-75"
              : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:opacity-75"
          } disabled:opacity-50 disabled:cursor-wait`}
        >
          {toggling
            ? <Loader2 size={11} className="animate-spin" />
            : user.is_active ? <UserCheck size={11} /> : <UserX size={11} />}
          {user.is_active ? t("activeStatus") : t("inactiveStatus")}
        </button>
      </TableCell>

      {/* Created */}
      <TableCell>
        <span className="text-[12px] font-mono text-[var(--text-muted)]">{createdDate}</span>
      </TableCell>

      {/* Actions */}
      <TableCell className="text-right">
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          title={t("delete")}
          className="hover:text-[var(--accent-crimson)] hover:bg-[var(--primary-soft)]"
        >
          <Trash2 size={14} />
        </Button>
      </TableCell>
    </TableRow>
  );
}

// ─── VerifyAdminModal ─────────────────────────────────────────────────────────

function VerifyAdminModal({ adminUsername, onClose, onVerified }: {
  adminUsername: string;
  onClose: () => void;
  onVerified: () => void;
}) {
  const { t } = useTranslation("settings");
  const [password, setPassword] = useState("");
  const [isWrong,  setIsWrong]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 80); }, []);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: adminUsername, password }),
      });
      if (!res.ok) { setIsWrong(true); setPassword(""); }
      else { onVerified(); }
    } catch { setIsWrong(true); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-5">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[400px] bg-[var(--bg-card)] rounded-[var(--radius-main)] overflow-hidden border border-[var(--border)] shadow-2xl">

        <div className="flex items-start justify-between p-7 pb-0">
          <Stack gap={4}>
            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {t("adminVerify")}
            </span>
            <Heading level={3}>{t("confirmIdentity")}</Heading>
          </Stack>
          <Button variant="ghost" size="icon" onClick={onClose}><X size={16} /></Button>
        </div>

        <form onSubmit={handleSubmit} className="p-7 pt-5">
          <Stack gap={16}>
            <Text variant="muted">
              {t("adminVerifyDesc")}
            </Text>

            <FormGroup label={t("adminPassword")} error={isWrong ? t("accessDenied") : undefined}>
              <div className="relative">
                <Lock size={14} className={`absolute left-4 top-1/2 -translate-y-1/2 ${isWrong ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}`} />
                <Input
                  ref={inputRef}
                  type="password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setIsWrong(false); }}
                  placeholder={t("yourPassword")}
                  isError={isWrong}
                  className="pl-10"
                  required
                />
              </div>
            </FormGroup>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={onClose} disabled={loading} className="flex-1">
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading || !password}
                leftIcon={loading ? <Loader2 size={14} className="animate-spin" /> : <Lock size={13} />}
                className="flex-[1.2]"
              >
                {loading ? t("verifying") : t("unlock")}
              </Button>
            </div>
          </Stack>
        </form>
      </div>
    </div>
  );
}

// ─── ChangeAdminPasswordModal ─────────────────────────────────────────────────

function ChangeAdminPasswordModal({ adminUsername, onClose }: {
  adminUsername: string;
  onClose: () => void;
}) {
  const { t } = useTranslation("settings");
  const [currentPwd,   setCurrentPwd]   = useState("");
  const [newPwd,       setNewPwd]       = useState("");
  const [confirmPwd,   setConfirmPwd]   = useState("");
  const [showCurrent,  setShowCurrent]  = useState(false);
  const [showNew,      setShowNew]      = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [wrongCurrent, setWrongCurrent] = useState(false);
  const [success,      setSuccess]      = useState(false);
  const [error,        setError]        = useState("");

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const mismatch = confirmPwd.length > 0 && newPwd !== confirmPwd;
  const canSubmit = currentPwd.length > 0 && newPwd.length > 0 && newPwd === confirmPwd && !loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setWrongCurrent(false);
    setError("");
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`${BASE}/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ current_password: currentPwd, new_password: newPwd }),
      });
      if (res.status === 401) { setWrongCurrent(true); setCurrentPwd(""); }
      else if (!res.ok) { setError(t("httpError", { status: res.status })); }
      else { setSuccess(true); }
    } catch (err: any) {
      setError(err.message || t("networkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-5">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[440px] bg-[var(--bg-card)] rounded-[var(--radius-main)] overflow-hidden border border-[var(--border)] shadow-2xl">

        <div className="flex items-start justify-between p-7 pb-0">
          <Stack gap={4}>
            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[var(--accent-crimson)]">
              {t("adminAccount")}
            </span>
            <Heading level={3}>{t("changePassword")}</Heading>
          </Stack>
          <Button variant="ghost" size="icon" onClick={onClose}><X size={16} /></Button>
        </div>

        {success ? (
          <div className="p-7 pt-5">
            <Stack gap={16}>
              <div className="flex flex-col items-center gap-4 py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-[var(--color-ok-soft)] text-[var(--color-ok)] flex items-center justify-center">
                  <Check size={22} />
                </div>
                <Stack gap={4}>
                  <Text weight={600}>{t("passwordChanged")}</Text>
                  <Text variant="muted" className="text-[12px]">{t("passwordChangedDesc")}</Text>
                </Stack>
              </div>
              <Button variant="primary" onClick={onClose} className="w-full">{t("close")}</Button>
            </Stack>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-7 pt-5">
            <Stack gap={16}>
              <FormGroup
                label={t("currentPassword")}
                error={wrongCurrent ? t("currentPasswordWrong") : undefined}
              >
                <div className="relative">
                  <Lock size={14} className={`absolute left-4 top-1/2 -translate-y-1/2 ${wrongCurrent ? "text-[var(--accent-crimson)]" : "text-[var(--text-muted)]"}`} />
                  <Input
                    type={showCurrent ? "text" : "password"}
                    value={currentPwd}
                    onChange={e => { setCurrentPwd(e.target.value); setWrongCurrent(false); }}
                    placeholder={t("yourPassword")}
                    isError={wrongCurrent}
                    className="pl-10 pr-12"
                    autoFocus
                  />
                  <button type="button" onClick={() => setShowCurrent(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">
                    {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </FormGroup>

              <FormGroup label={t("newPassword")}>
                <div className="relative">
                  <Input
                    type={showNew ? "text" : "password"}
                    value={newPwd}
                    onChange={e => setNewPwd(e.target.value)}
                    placeholder={t("securePassword")}
                    className="pr-12"
                  />
                  <button type="button" onClick={() => setShowNew(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">
                    {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </FormGroup>

              <FormGroup
                label={t("confirmNewPassword")}
                error={mismatch ? t("passwordMismatch") : undefined}
              >
                <Input
                  type="password"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  placeholder={t("confirmNewPassword")}
                  isError={mismatch}
                />
              </FormGroup>

              {error && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-[var(--radius-md)] bg-[var(--primary-soft)] border border-[var(--accent-crimson)]/20">
                  <AlertCircle size={14} className="text-[var(--accent-crimson)] flex-shrink-0" />
                  <Text className="text-[var(--accent-crimson)] text-[12px]">{error}</Text>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button variant="secondary" onClick={onClose} disabled={loading} className="flex-1">
                  {t("cancel")}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!canSubmit}
                  leftIcon={loading ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={13} />}
                  className="flex-[1.2]"
                >
                  {loading ? t("saving") : t("changePassword")}
                </Button>
              </div>
            </Stack>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── CreateAccountModal ───────────────────────────────────────────────────────

function CreateAccountModal({ departments, existingDeptIds, onClose, onCreate }: {
  departments: { id: number; name: string }[];
  existingDeptIds: number[];
  onClose: () => void;
  onCreate: (data: { username: string; password: string; department_id: number }) => Promise<void>;
}) {
  const { t } = useTranslation("settings");
  const [username,     setUsername]     = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deptId,       setDeptId]       = useState<number | "">(departments[0]?.id ?? "");
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");

  const alreadyHasAccount = deptId !== "" && existingDeptIds.includes(Number(deptId));

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || deptId === "") return;
    setLoading(true);
    setError("");
    try {
      await onCreate({ username: username.trim(), password, department_id: Number(deptId) });
    } catch (err: any) {
      setError(err.message || t("cannotCreateAccount"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-5">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[460px] bg-[var(--bg-card)] rounded-[var(--radius-main)] overflow-hidden border border-[var(--border)] shadow-2xl">

        <div className="flex items-start justify-between p-7 pb-0">
          <Stack gap={4}>
            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[var(--accent-crimson)]">
              {t("newAccount")}
            </span>
            <Heading level={3}>{t("createManagerAccount")}</Heading>
          </Stack>
          <Button variant="ghost" size="icon" onClick={onClose}><X size={16} /></Button>
        </div>

        <form onSubmit={handleSubmit} className="p-7 pt-5">
          <Stack gap={16}>
            <FormGroup label={t("usernameLabel")}>
              <Input
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder={t("exampleUsername")}
                autoFocus
                required
              />
            </FormGroup>

            <FormGroup label={t("passwordLabel")}>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={t("securePassword")}
                  required
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </FormGroup>

            <FormGroup
              label={t("department")}
              helperText={alreadyHasAccount ? t("deptAlreadyHasAccount") : undefined}
            >
              <SearchableSelect
                value={deptId}
                onChange={v => setDeptId(v === "" ? "" : Number(v))}
                options={departments.map(d => ({ value: d.id, label: d.name }))}
              />
            </FormGroup>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-[var(--radius-md)] bg-[var(--primary-soft)] border border-[var(--accent-crimson)]/20">
                <AlertCircle size={14} className="text-[var(--accent-crimson)] flex-shrink-0" />
                <Text className="text-[var(--accent-crimson)] text-[12px]">{error}</Text>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={onClose} disabled={loading} className="flex-1">
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading || !username.trim() || !password.trim() || deptId === ""}
                leftIcon={loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                className="flex-[1.2]"
              >
                {loading ? t("creating") : t("newAccount")}
              </Button>
            </div>
          </Stack>
        </form>
      </div>
    </div>
  );
}

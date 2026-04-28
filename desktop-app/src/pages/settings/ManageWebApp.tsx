import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import BlankPage from "../../components/ui/BlankPage";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import ReturnButton from "../../components/ui/ReturnButton";
import { T, sans, mono, serif } from "../../lib/tokens";
import { useAuthStore } from "../../store/auth";
import { api } from "../../lib/api";
import {
  Search,
  Building2,
  Trash2,
  Loader2,
  UserCheck,
  UserX,
  ArrowRight,
  X,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldAlert,
  Copy,
  Check,
} from "lucide-react";

/* ── Types ───────────────────────────────────────────────────────────────── */

interface WebUser {
  id: number;
  username: string;
  password_plain: string;
  department_id: number;
  is_active: boolean;
  created_at: string | null;
}

/* ── API ─────────────────────────────────────────────────────────────────── */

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
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return res.json();
}

const webUsersApi = {
  list: () => apiFetch<WebUser[]>("/api/web-users"),
  create: (data: { username: string; password: string; department_id: number }) =>
    apiFetch<WebUser>("/api/web-users", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: { username?: string; password?: string; department_id?: number; is_active?: boolean }) =>
    apiFetch<WebUser>(`/api/web-users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) =>
    apiFetch<void>(`/api/web-users/${id}`, { method: "DELETE" }),
};

/* ── Main component ──────────────────────────────────────────────────────── */

export default function ManageWebApp() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore(s => s.user);

  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WebUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  // Session-level password unlock: once admin verifies once, passwords + delete are unlocked
  const [adminVerified, setAdminVerified] = useState(false);
  // "verify" mode: either "reveal" (for passwords) or "delete" (gate delete confirm)
  const [verifyReason, setVerifyReason] = useState<"reveal" | "delete">("reveal");
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["web-users"],
    queryFn: webUsersApi.list,
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const deptMap = useMemo(() => {
    const m = new Map<number, string>();
    departments.forEach(d => d.id != null && m.set(d.id, d.name));
    return m;
  }, [departments]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(u =>
      u.username.toLowerCase().includes(q) ||
      (deptMap.get(u.department_id) || "").toLowerCase().includes(q)
    );
  }, [users, search, deptMap]);

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      webUsersApi.update(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["web-users"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: webUsersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["web-users"] });
      setDeleteTarget(null);
    },
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try { await deleteMutation.mutateAsync(deleteTarget.id); }
    finally { setIsDeleting(false); }
  };

  const requestDelete = (user: WebUser) => {
    setDeleteTarget(user);
    if (!adminVerified) {
      setVerifyReason("delete");
      setShowVerifyModal(true);
    }
  };

  if (isLoading) {
    return (
      <div style={{ height: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <Loader2 className="mwa-spin" size={32} style={{ color: T.primary }} />
        <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", color: T.muted, textTransform: "uppercase" }}>
          Loading accounts…
        </span>
      </div>
    );
  }

  return (
    <BlankPage
      eyebrow="Admin · Access Control"
      title="Web App Users"
      subtitle="Manage portal manager accounts, sub-department access, and credentials."
    >
      {/* Toolbar */}
      <div style={{
        display: "flex", alignItems: "center", gap: 16, marginBottom: 24,
        padding: "12px 16px", background: T.surface,
        border: `1px solid ${T.border}`, borderRadius: 16,
        boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
      }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.muted }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by username or department…"
            style={{
              width: "100%", padding: "10px 12px 10px 40px",
              borderRadius: 10, border: `1px solid ${T.border}`,
              background: T.bg, fontFamily: sans, fontSize: 14,
              outline: "none", color: T.ink,
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Stat label="Total" value={users.length} />
          <Stat label="Active" value={users.filter(u => u.is_active).length} color="#22c55e" />
        </div>

        <PlusRotateButton
          ariaLabel="Create account"
          onClick={() => setShowCreate(true)}
          style={{ width: 40, height: 40, borderRadius: 10 }}
        />
      </div>

      {/* Table */}
      <div style={{
        background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: 18, overflow: "hidden",
        boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "rgba(0,0,0,0.02)", borderBottom: `1px solid ${T.border}` }}>
              <th style={TH}>User</th>
              <th style={TH}>Department</th>
              <th style={TH}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  Password
                  {adminVerified && (
                    <span style={{ padding: "2px 7px", borderRadius: 6, background: "rgba(34,197,94,0.1)", color: "#22c55e", fontSize: 9, fontWeight: 800, letterSpacing: "0.1em" }}>
                      UNLOCKED
                    </span>
                  )}
                </div>
              </th>
              <th style={TH}>Status</th>
              <th style={TH}>Created</th>
              <th style={{ ...TH, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u, idx) => (
              <UserRow
                key={u.id}
                user={u}
                deptName={deptMap.get(u.department_id) || `Dept #${u.department_id}`}
                isLast={idx === filteredUsers.length - 1}
                adminVerified={adminVerified}
                onNeedVerify={() => { setVerifyReason("reveal"); setShowVerifyModal(true); }}
                onToggle={() => toggleMutation.mutate({ id: u.id, is_active: !u.is_active })}
                onDelete={() => requestDelete(u)}
                toggling={toggleMutation.isPending && toggleMutation.variables?.id === u.id}
              />
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div style={{ padding: "80px 20px", textAlign: "center" }}>
            <ShieldCheck size={48} style={{ color: T.muted, opacity: 0.2, margin: "0 auto 16px" }} />
            <h3 style={{ fontFamily: serif, fontSize: 24, color: T.muted, margin: 0 }}>No accounts found</h3>
            <p style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Try adjusting your search or create a new account.</p>
          </div>
        )}
      </div>

      {/* Delete Dialog — no extra password needed, admin was already verified */}
      <DeleteConfirmDialog
        open={!!deleteTarget && adminVerified}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Manager Account"
        description={`This will permanently remove the account for "${deleteTarget?.username}". The manager will lose all access to the web portal.`}
        confirmLabel="Delete Account"
        loading={isDeleting}
        requirePassword={false}
      />

      {/* Admin verify modal */}
      {showVerifyModal && (
        <VerifyAdminModal
          adminUsername={currentUser?.username || "admin"}
          onClose={() => { setShowVerifyModal(false); if (verifyReason === "delete") setDeleteTarget(null); }}
          onVerified={() => {
            setAdminVerified(true);
            setShowVerifyModal(false);
            // deleteTarget is already set; the dialog opens automatically via `adminVerified && deleteTarget`
          }}
        />
      )}

      {/* Create Account Modal */}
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

      <style>{`
        .mwa-spin { animation: mwa-r 1s linear infinite; }
        @keyframes mwa-r { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .mwa-row:hover { background: rgba(0,0,0,0.015); }
        .mwa-row:hover .mwa-cta { opacity: 1 !important; transform: translateX(0) !important; }
        .mwa-shake {
          animation: mwa-shake 0.4s cubic-bezier(0.36,0.07,0.19,0.97) both;
        }
        @keyframes mwa-shake {
          0%,100% { transform: translateX(0); }
          20% { transform: translateX(-4px); }
          40% { transform: translateX(4px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
      `}</style>
    </BlankPage>
  );
}

/* ── UserRow ─────────────────────────────────────────────────────────────── */

function UserRow({
  user, deptName, isLast, adminVerified, onNeedVerify, onToggle, onDelete, toggling,
}: {
  user: WebUser;
  deptName: string;
  isLast: boolean;
  adminVerified: boolean;
  onNeedVerify: () => void;
  onToggle: () => void;
  onDelete: () => void;
  toggling: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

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
    ? new Date(user.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

  return (
    <tr
      className="mwa-row"
      style={{ borderBottom: isLast ? "none" : `1px solid ${T.border}`, transition: "background 150ms" }}
    >
      {/* User */}
      <td style={{ padding: "16px 20px", borderLeft: `3px solid ${user.is_active ? "#22c55e" : T.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: user.is_active ? "rgba(34,197,94,0.1)" : "rgba(0,0,0,0.04)",
            color: user.is_active ? "#22c55e" : T.muted,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: 14, fontFamily: mono,
          }}>
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600, color: T.ink, fontSize: 14 }}>{user.username}</div>
            <div style={{ fontSize: 11, color: T.muted, fontFamily: mono }}>ID: {user.id}</div>
          </div>
        </div>
      </td>

      {/* Department */}
      <td style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.ink2 }}>
          <Building2 size={14} style={{ color: T.muted }} />
          {deptName}
        </div>
      </td>

      {/* Password */}
      <td style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{
            fontFamily: mono, fontSize: 13,
            color: revealed ? T.ink : T.muted,
            letterSpacing: revealed ? "0.04em" : "0.12em",
            minWidth: 80,
          }}>
            {revealed ? user.password_plain : "••••••••"}
          </span>
          <button
            onClick={handleEyeClick}
            title={adminVerified ? (revealed ? "Hide password" : "Show password") : "Admin verification required"}
            style={iconBtn}
            onMouseEnter={e => { e.currentTarget.style.color = T.primary; e.currentTarget.style.borderColor = T.primary; }}
            onMouseLeave={e => { e.currentTarget.style.color = T.muted; e.currentTarget.style.borderColor = T.border; }}
          >
            {adminVerified
              ? (revealed ? <EyeOff size={12} /> : <Eye size={12} />)
              : <Lock size={12} />
            }
          </button>
          {revealed && (
            <button
              onClick={handleCopy}
              title="Copy password"
              style={{ ...iconBtn, color: copied ? "#22c55e" : T.muted, borderColor: copied ? "#22c55e" : T.border }}
              onMouseEnter={e => { if (!copied) { e.currentTarget.style.color = T.primary; e.currentTarget.style.borderColor = T.primary; } }}
              onMouseLeave={e => { if (!copied) { e.currentTarget.style.color = T.muted; e.currentTarget.style.borderColor = T.border; } }}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          )}
        </div>
      </td>

      {/* Status */}
      <td style={{ padding: "16px 20px" }}>
        <button
          onClick={onToggle}
          disabled={toggling}
          title={user.is_active ? "Click to deactivate" : "Click to activate"}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "5px 12px", borderRadius: 20, border: "1px solid",
            borderColor: user.is_active ? "rgba(34,197,94,0.3)" : "rgba(0,0,0,0.1)",
            background: user.is_active ? "rgba(34,197,94,0.08)" : "rgba(0,0,0,0.03)",
            cursor: toggling ? "wait" : "pointer",
            fontSize: 10, fontWeight: 800, fontFamily: mono,
            textTransform: "uppercase", letterSpacing: "0.08em",
            color: user.is_active ? "#22c55e" : T.muted,
            transition: "all 200ms", opacity: toggling ? 0.6 : 1,
          }}
        >
          {toggling
            ? <Loader2 size={11} className="mwa-spin" />
            : user.is_active ? <UserCheck size={11} /> : <UserX size={11} />
          }
          {user.is_active ? "Active" : "Inactive"}
        </button>
      </td>

      {/* Created */}
      <td style={{ padding: "16px 20px" }}>
        <span style={{ fontSize: 12, color: T.muted, fontFamily: mono }}>{createdDate}</span>
      </td>

      {/* Actions */}
      <td style={{ padding: "16px 20px", textAlign: "right" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <div className="mwa-cta" style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
            color: T.primary, opacity: 0, transform: "translateX(4px)",
            transition: "opacity 180ms, transform 180ms",
          }}>
            Manage <ArrowRight size={12} />
          </div>
          <button
            onClick={onDelete}
            title="Delete account"
            style={iconBtn}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#ef4444"; e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.background = "rgba(239,68,68,0.06)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; e.currentTarget.style.background = "transparent"; }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ── VerifyAdminModal ────────────────────────────────────────────────────── */

function VerifyAdminModal({
  adminUsername,
  onClose,
  onVerified,
}: {
  adminUsername: string;
  onClose: () => void;
  onVerified: () => void;
}) {
  const [password, setPassword] = useState("");
  const [isWrong, setIsWrong] = useState(false);
  const [loading, setLoading] = useState(false);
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
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.4)", backdropFilter: "blur(8px)" }} />
      <div style={{
        position: "relative", width: "100%", maxWidth: 400,
        background: "#fff", borderRadius: 20, overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.08)",
        boxShadow: "0 32px 64px -16px rgba(0,0,0,0.2)",
      }}>
        <div style={{ padding: "28px 32px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.muted, marginBottom: 6 }}>
              Admin Verification
            </div>
            <h2 style={{ fontFamily: serif, fontSize: 24, fontWeight: 400, color: "#1A1A17", margin: 0, lineHeight: 1.1 }}>
              Confirm your identity
            </h2>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "20px 32px 32px", display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ fontFamily: sans, fontSize: 14, color: T.muted, margin: 0, lineHeight: 1.5 }}>
            Enter your admin password to unlock password visibility for this session.
          </p>

          <div style={{ position: "relative" }}>
            <Lock size={14} style={{
              position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
              color: isWrong ? "#ef4444" : T.muted,
            }} />
            <input
              ref={inputRef}
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setIsWrong(false); }}
              placeholder="Your admin password"
              className={isWrong ? "mwa-shake" : ""}
              required
              style={{
                ...inputStyle,
                paddingLeft: 42,
                border: `1.5px solid ${isWrong ? "#ef4444" : "rgba(0,0,0,0.1)"}`,
                boxShadow: isWrong ? "0 0 0 4px rgba(239,68,68,0.1)" : "none",
              }}
            />
          </div>

          {isWrong && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: mono, fontSize: 10, fontWeight: 700, color: "#ef4444", textTransform: "uppercase" }}>
              <ShieldAlert size={12} /> Access Denied — wrong password
            </div>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <ReturnButton label="Cancel" onClick={onClose} disabled={loading} style={{ flex: 1, height: 44 }} />
            <button
              type="submit"
              disabled={loading || !password}
              style={{
                flex: 1.2, height: 44, borderRadius: 10,
                background: "#1A1A17", color: "#fff", border: "none",
                cursor: loading ? "wait" : "pointer",
                fontFamily: mono, fontSize: 10, fontWeight: 800,
                textTransform: "uppercase", letterSpacing: "0.1em",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                opacity: (loading || !password) ? 0.6 : 1,
              }}
            >
              {loading ? <Loader2 size={14} className="mwa-spin" /> : <Lock size={13} />}
              {loading ? "Verifying…" : "Unlock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── CreateAccountModal ──────────────────────────────────────────────────── */

function CreateAccountModal({
  departments,
  existingDeptIds,
  onClose,
  onCreate,
}: {
  departments: { id: number; name: string }[];
  existingDeptIds: number[];
  onClose: () => void;
  onCreate: (data: { username: string; password: string; department_id: number }) => Promise<void>;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deptId, setDeptId] = useState<number | "">(() => departments[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      setError(err.message || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(16,14,12,0.4)", backdropFilter: "blur(8px)" }} />
      <div style={{
        position: "relative", width: "100%", maxWidth: 460,
        background: "#fff", borderRadius: 20, overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.08)",
        boxShadow: "0 32px 64px -16px rgba(0,0,0,0.2)",
      }}>
        <div style={{ padding: "28px 32px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.primary, marginBottom: 6 }}>
              New Account
            </div>
            <h2 style={{ fontFamily: serif, fontSize: 26, fontWeight: 400, color: "#1A1A17", margin: 0, lineHeight: 1.1 }}>
              Create Manager Account
            </h2>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.muted, padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "24px 32px 32px", display: "flex", flexDirection: "column", gap: 16 }}>
          <Field label="Username">
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="e.g. dir_finance"
              autoFocus
              required
              style={inputStyle}
            />
          </Field>

          <Field label="Password">
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter secure password"
                required
                style={{ ...inputStyle, paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: T.muted, display: "flex" }}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </Field>

          <Field label="Sub-Department">
            <select
              value={deptId}
              onChange={e => setDeptId(e.target.value === "" ? "" : Number(e.target.value))}
              required
              style={{ ...inputStyle, cursor: "pointer" }}
            >
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            {alreadyHasAccount && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#f59e0b", fontFamily: mono, marginTop: 6 }}>
                <AlertCircle size={12} />
                This department already has a manager account.
              </div>
            )}
          </Field>

          {error && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", fontSize: 12, color: "#ef4444", fontFamily: mono }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <ReturnButton label="Cancel" onClick={onClose} disabled={loading} style={{ flex: 1, height: 44 }} />
            <button
              type="submit"
              disabled={loading || !username.trim() || !password.trim() || deptId === ""}
              style={{
                flex: 1.2, height: 44, borderRadius: 10,
                background: T.primary, color: "#fff", border: "none",
                cursor: loading ? "wait" : "pointer",
                fontFamily: mono, fontSize: 10, fontWeight: 800,
                textTransform: "uppercase", letterSpacing: "0.1em",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                opacity: (loading || !username.trim() || !password.trim() || deptId === "") ? 0.6 : 1,
                boxShadow: "0 4px 12px rgba(228,36,28,0.2)",
              }}
            >
              {loading && <Loader2 size={14} className="mwa-spin" />}
              {loading ? "Creating…" : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Small helpers ───────────────────────────────────────────────────────── */

function Stat({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div style={{ textAlign: "right" }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: T.muted }}>{label}</div>
      <div style={{ fontFamily: serif, fontSize: 28, color: color || T.ink, lineHeight: 1 }}>{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.muted }}>{label}</label>
      {children}
    </div>
  );
}

/* ── Shared styles ───────────────────────────────────────────────────────── */

const TH: React.CSSProperties = {
  padding: "14px 20px",
  fontSize: 11,
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: T.muted,
};

const iconBtn: React.CSSProperties = {
  width: 28, height: 28, borderRadius: 7,
  border: `1px solid ${T.border}`,
  background: "transparent", cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center",
  color: T.muted, transition: "all 150ms", flexShrink: 0,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 44,
  padding: "0 14px",
  borderRadius: 10,
  border: "1.5px solid rgba(0,0,0,0.1)",
  background: "rgba(0,0,0,0.02)",
  fontFamily: sans,
  fontSize: 14,
  color: "#1A1A17",
  outline: "none",
  boxSizing: "border-box",
};

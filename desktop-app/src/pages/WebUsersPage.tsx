import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const BASE = "http://127.0.0.1:3001";

interface WebUser {
  id?: number;
  username: string;
  department_id: number;
  is_active: boolean;
  created_at?: string;
}

interface Department {
  id?: number;
  name: string;
}

interface CreateForm {
  username: string;
  password: string;
  department_id: string;
}

const EMPTY_FORM: CreateForm = { username: "", password: "", department_id: "" };

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `${res.status} ${res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

const WebUsersPage: React.FC = () => {
  const qc = useQueryClient();
  const [form, setForm] = useState<CreateForm>(EMPTY_FORM);
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<CreateForm & { is_active: boolean }>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const { data: users = [], isLoading: loadingUsers } = useQuery<WebUser[]>({
    queryKey: ["web-users"],
    queryFn: () => apiFetch("/api/web-users"),
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: () => apiFetch("/api/departments"),
  });

  const deptMap = Object.fromEntries(departments.map((d) => [d.id, d.name]));

  const createMutation = useMutation({
    mutationFn: (data: { username: string; password: string; department_id: number }) =>
      apiFetch<WebUser>("/api/web-users", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["web-users"] });
      setForm(EMPTY_FORM);
      setFormError(null);
    },
    onError: (e: Error) => setFormError(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      apiFetch<WebUser>(`/api/web-users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["web-users"] });
      setEditId(null);
      setEditForm({});
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/web-users/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["web-users"] }),
  });

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.username.trim()) { setFormError("Username is required"); return; }
    if (!form.password.trim()) { setFormError("Password is required"); return; }
    if (!form.department_id)   { setFormError("Department is required"); return; }
    setFormError(null);
    createMutation.mutate({
      username: form.username.trim(),
      password: form.password,
      department_id: Number(form.department_id),
    });
  }

  function startEdit(user: WebUser) {
    setEditId(user.id ?? null);
    setEditForm({ username: user.username, department_id: String(user.department_id), is_active: user.is_active });
  }

  function saveEdit(id: number) {
    const payload: Record<string, unknown> = {};
    if (editForm.username)     payload.username      = editForm.username;
    if (editForm.password)     payload.password      = editForm.password;
    if (editForm.department_id) payload.department_id = Number(editForm.department_id);
    if (editForm.is_active !== undefined) payload.is_active = editForm.is_active;
    updateMutation.mutate({ id, data: payload });
  }

  return (
    <div className="model-page">
      <div className="model-page-header">
        <h1 className="model-page-title">
          <div className="model-page-title-icon">🌐</div>
          Web Users
        </h1>
        <p className="model-page-subtitle">
          Managers with read-only access to their sub-department data via the public API (port 3000).
        </p>
      </div>

      <div className="model-page-body">
        {/* ── Create form ── */}
        <div className="form-card">
          <div className="form-card-header">
            <div className="form-card-title">
              <span className="form-card-title-dot" />
              Create Web User
            </div>
          </div>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Username *</label>
                <input
                  className="form-input"
                  placeholder="e.g. dept_manager"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Password *</label>
                <input
                  className="form-input"
                  type="password"
                  placeholder="Initial password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Department *</label>
                <select
                  className="form-select"
                  value={form.department_id}
                  onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                >
                  <option value="">Select department…</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>
            {formError && (
              <div style={{ padding: "0 24px 12px", color: "var(--danger)", fontSize: 12 }}>
                {formError}
              </div>
            )}
            <div className="form-actions">
              <button className="btn-primary" type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating…" : "✚ Create User"}
              </button>
            </div>
          </form>
        </div>

        {/* ── Table ── */}
        <div className="table-card">
          <div className="table-card-header">
            <div className="table-card-title">
              🌐 Web Users
              <span className="table-card-count">{users.length}</span>
            </div>
          </div>
          <div className="table-wrapper">
            {loadingUsers ? (
              <div className="loading-state"><div className="loading-spinner" /></div>
            ) : users.length === 0 ? (
              <div className="table-empty">
                <div className="table-empty-icon">🌐</div>
                No web users yet.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      {editId === u.id ? (
                        <>
                          <td>{u.id}</td>
                          <td>
                            <input
                              className="form-input"
                              style={{ height: 30, fontSize: 12 }}
                              value={editForm.username ?? ""}
                              onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                            />
                          </td>
                          <td>
                            <select
                              className="form-select"
                              style={{ height: 30, fontSize: 12 }}
                              value={editForm.department_id ?? ""}
                              onChange={(e) => setEditForm({ ...editForm, department_id: e.target.value })}
                            >
                              {departments.map((d) => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select"
                              style={{ height: 30, fontSize: 12 }}
                              value={editForm.is_active ? "true" : "false"}
                              onChange={(e) => setEditForm({ ...editForm, is_active: e.target.value === "true" })}
                            >
                              <option value="true">Active</option>
                              <option value="false">Inactive</option>
                            </select>
                          </td>
                          <td>
                            <input
                              className="form-input"
                              style={{ height: 30, fontSize: 12 }}
                              placeholder="New password (optional)"
                              type="password"
                              value={editForm.password ?? ""}
                              onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                            />
                          </td>
                          <td style={{ display: "flex", gap: 6 }}>
                            <button
                              className="btn-primary"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              onClick={() => saveEdit(u.id!)}
                              disabled={updateMutation.isPending}
                            >
                              Save
                            </button>
                            <button
                              className="btn-secondary"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              onClick={() => { setEditId(null); setEditForm({}); }}
                            >
                              Cancel
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{u.id}</td>
                          <td style={{ fontWeight: 500 }}>{u.username}</td>
                          <td>{deptMap[u.department_id] ?? `#${u.department_id}`}</td>
                          <td>
                            <span style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: "2px 8px",
                              borderRadius: 999,
                              background: u.is_active ? "rgba(52,211,153,0.12)" : "var(--danger-bg)",
                              color: u.is_active ? "var(--success)" : "var(--danger)",
                            }}>
                              {u.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td style={{ color: "var(--text-muted)", fontSize: 12 }}>
                            {u.created_at ?? "—"}
                          </td>
                          <td style={{ display: "flex", gap: 6 }}>
                            <button
                              className="btn-secondary"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              onClick={() => startEdit(u)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn-danger"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              onClick={() => {
                                if (confirm(`Delete user "${u.username}"?`)) deleteMutation.mutate(u.id!);
                              }}
                              disabled={deleteMutation.isPending}
                            >
                              Delete
                            </button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ── API info ── */}
        <div className="form-card">
          <div className="form-card-header">
            <div className="form-card-title">
              <span className="form-card-title-dot" />
              Manager API Endpoints (port 3000)
            </div>
          </div>
          <div style={{ padding: "16px 24px", display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              ["POST", "/api/auth/login",                "{ username, password } → { token }"],
              ["GET",  "/api/auth/me",                   "Bearer token → user profile"],
              ["GET",  "/api/my/employees",              "Bearer token → employees in manager's department"],
              ["GET",  "/api/my/training-assignments",   "Bearer token → training assignments for department"],
              ["GET",  "/api/my/training-histories",     "Bearer token → training histories for department employees"],
            ].map(([method, path, desc]) => (
              <div key={path} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12 }}>
                <span style={{
                  fontFamily: "monospace",
                  fontWeight: 700,
                  fontSize: 10,
                  padding: "2px 6px",
                  borderRadius: 4,
                  background: method === "POST" ? "rgba(251,191,36,0.12)" : "rgba(52,211,153,0.12)",
                  color: method === "POST" ? "var(--warning)" : "var(--success)",
                  minWidth: 36,
                  textAlign: "center",
                }}>
                  {method}
                </span>
                <code style={{ color: "var(--text-accent)", fontFamily: "monospace" }}>{path}</code>
                <span style={{ color: "var(--text-muted)" }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebUsersPage;

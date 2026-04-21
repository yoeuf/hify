import type {
  Department,
  CreateDepartmentRequest,
  UpdateDepartmentRequest,
  Formation,
  CreateFormationRequest,
  Personnel,
  CreatePersonnelRequest,
  AteModule,
  AteSession,
  LoginRequest,
  LoginResponse,
  User,
} from "../types/index.ts";

export interface ApiClientConfig {
  baseUrl: string;
  getToken?: () => string | null;
}

export function createApiClient(config: ApiClientConfig) {
  const { baseUrl } = config;

  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const token = config.getToken?.();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
    if (!res.ok) {
      throw new Error(`API error: ${res.status} ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }

  return {
    // Auth
    login: (data: LoginRequest) =>
      request<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    me: () => request<User>("/api/auth/me"),

    // Departments
    listDepartments: () => request<Department[]>("/api/departments"),
    getDepartment: (id: number) => request<Department>(`/api/departments/${id}`),
    createDepartment: (data: CreateDepartmentRequest) =>
      request<Department>("/api/departments", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateDepartment: (id: number, data: UpdateDepartmentRequest) =>
      request<Department>(`/api/departments/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteDepartment: (id: number) =>
      request<void>(`/api/departments/${id}`, { method: "DELETE" }),

    // Formations
    listFormations: () => request<Formation[]>("/api/formations"),
    createFormation: (data: CreateFormationRequest) =>
      request<Formation>("/api/formations", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    // Personnel
    listPersonnel: () => request<Personnel[]>("/api/personnel"),
    createPersonnel: (data: CreatePersonnelRequest) =>
      request<Personnel>("/api/personnel", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    // ATE
    listAteModules: () => request<AteModule[]>("/api/ate/modules"),
    listAteSessions: () => request<AteSession[]>("/api/ate/sessions"),
  };
}

import type {
  Year,
  Department,
  BudgetProfile,
  Employee,
  Training,
  TrainingAssignment,
  TrainingHistory,
  RecurringProgram,
  ProgramProgress,
  Session,
  SessionAttendance,
  SessionProof,
  Teacher,
  TeacherProgram,
  SystemLog,
  Configuration,
  CreateRequest,
  UpdateRequest,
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
    const isFormData = options?.body instanceof FormData;
    
    // We pass any custom headers provided in options, but apply our auth token.
    // If it's not FormData, we default to application/json unless explicitly overridden.
    const customHeaders = (options?.headers as Record<string, string>) || {};
    const headers: Record<string, string> = {
      ...(!isFormData && { "Content-Type": "application/json" }),
      ...customHeaders,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
    if (!res.ok) {
      throw new Error(`API error: ${res.status} ${res.statusText}`);
    }
    if (res.status === 204 || res.headers.get("content-length") === "0") {
      return {} as T;
    }
    return res.json() as Promise<T>;
  }

  function createCrud<T>(resource: string) {
    return {
      list: () => request<T[]>(`/api/${resource}`),
      get: (id: number) => request<T>(`/api/${resource}/${id}`),
      create: (data: CreateRequest<T>) =>
        request<T>(`/api/${resource}`, {
          method: "POST",
          body: JSON.stringify(data),
        }),
      update: (id: number, data: UpdateRequest<T>) =>
        request<T>(`/api/${resource}/${id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        }),
      delete: (id: number) =>
        request<void>(`/api/${resource}/${id}`, { method: "DELETE" }),
    };
  }

  return {
    subDepartments: () => request<string[]>("/api/sub-departments"),

    // Auth
    login: (data: LoginRequest) =>
      request<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    me: () => request<User>("/api/auth/me"),

    // Resources
    years: createCrud<Year>("years"),
    departments: createCrud<Department>("departments"),
    budgetProfiles: createCrud<BudgetProfile>("budget-profiles"),
    employees: createCrud<Employee>("employees"),
    trainings: createCrud<Training>("trainings"),
    trainingAssignments: createCrud<TrainingAssignment>("training-assignments"),
    trainingHistories: createCrud<TrainingHistory>("training-histories"),
    recurringPrograms: createCrud<RecurringProgram>("recurring-programs"),
    programProgress: createCrud<ProgramProgress>("program-progress"),
    seedAteProgress: () => request<{ seeded: number }>("/api/program-progress/seed-ate", { method: "POST" }),
    sessions: createCrud<Session>("sessions"),
    sessionAttendances: createCrud<SessionAttendance>("session-attendances"),
    sessionProofs: {
      ...createCrud<SessionProof>("session-proofs"),
      upload: (sessionId: number, file: File) => {
        const formData = new FormData();
        formData.append("session_id", sessionId.toString());
        formData.append("file", file);
        return request<SessionProof>("/api/session-proofs/upload", {
          method: "POST",
          body: formData,
          // Do not set Content-Type header, let the browser set it with boundary
          headers: config.getToken?.() ? { Authorization: `Bearer ${config.getToken()}` } : {},
        });
      },
    },
    teachers: createCrud<Teacher>("teachers"),
    teacherPrograms: createCrud<TeacherProgram>("teacher-programs"),
    systemLogs: createCrud<SystemLog>("system-logs"),
    configurations: createCrud<Configuration>("configurations"),
  };
}

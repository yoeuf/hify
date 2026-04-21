// Department
export interface Department {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDepartmentRequest {
  name: string;
}

export interface UpdateDepartmentRequest {
  name: string;
}

// Personnel
export type PersonnelRank = "c" | "m" | "e"; // cadre, maitrise, execution

export interface Personnel {
  id: number;
  name: string;
  rank: PersonnelRank;
  department_id: number;
  is_ate: boolean;
  ate_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePersonnelRequest {
  name: string;
  rank: PersonnelRank;
  department_id: number;
  is_ate?: boolean;
  ate_active?: boolean;
}

// Formation
export type FormationType = "common" | "specific";
export type FormationRecurrence = "fixed" | "recurring";

export interface Formation {
  id: number;
  name: string;
  type: FormationType;
  recurrence: FormationRecurrence;
  location: string;
  duration_days: number;
  created_at: string;
  updated_at: string;
}

export interface CreateFormationRequest {
  name: string;
  type: FormationType;
  recurrence: FormationRecurrence;
  location: string;
  duration_days: number;
}

// ATE
export interface AteModule {
  id: number;
  name: string;
  expiration_years: number;
  created_at: string;
  updated_at: string;
}

export interface AteSession {
  id: number;
  module_id: number;
  date: string;
  teacher_name: string;
  is_external_teacher: boolean;
  created_at: string;
  updated_at: string;
}

// Auth
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface User {
  id: number;
  username: string;
  role: "admin" | "manager";
  department_id: number | null;
}

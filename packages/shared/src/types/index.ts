// ENUMS
export type Grade = "cadre" | "maitrise" | "execution";
export type AteStatus = "none" | "active" | "inactive";
export type TrainingCategory = "common" | "specific";
export type AssignmentStatus = "planned" | "ongoing" | "completed" | "cancelled" | "reallocated";
export type HistoryOutcome = "completed" | "absent" | "partial";
export type SessionStatus = "scheduled" | "completed" | "cancelled";
export type LogType = "import" | "audit" | "attendance" | "reallocation";

// CORE ORGANISATION
export interface Year {
  id?: number;
  value: number;
}

export interface Department {
  id?: number;
  name: string;
}

export interface BudgetProfile {
  id?: number;
  name: string;
  mission_fee: number;
  transport_fee: number;
  max_days: number;
  mission_per_night: boolean;
  transport_per_night: boolean;
}
export interface EmployeeMetadata {
  job_title?: string;
  birth_date?: string;
  diploma?: string;
  diploma_date?: string;
}

export interface Employee {
  id?: number;
  name: string;
  speciality?: string;
  grade: Grade;
  department_id?: number;
  budget_profile_id?: number;
  ate_status: AteStatus;
  is_active: boolean;
  start_date?: string;
  sub_department?: string;
  metadata?: EmployeeMetadata;
}

// TRAINING
export interface Training {
  id?: number;
  title: string;
  location?: string;
  category: TrainingCategory;
  is_internal: boolean;
}

export interface TrainingAssignment {
  id?: number;
  training_id: number;
  department_id: number;
  year_id: number;
  duration_days: number;
  status: AssignmentStatus;
  is_reallocated: boolean;
  budget_override?: number;
  notes?: string;
  start_month?: number;
  end_date?: string;
  realized_budget?: number;
  realized_cout_stage?: number;
  realized_frais_mission?: number;
  realized_frais_hebt_rest?: number;
  realized_frais_formation?: number;
}

export interface TrainingHistory {
  id?: number;
  employee_id: number;
  assignment_id: number;
  outcome: HistoryOutcome;
  completion_date?: string;
}

// RECURRING PROGRAMS
export interface RecurringProgram {
  id?: number;
  name: string;
  target_group: string;
  hours: number;
  recurrence_months: number;
}

export interface ProgramProgress {
  id?: number;
  employee_id: number;
  program_id: number;
  is_current: boolean;
  expiry_date?: string;
  hours_count: number;
}

export interface SessionProof {
  id?: number;
  session_id: number;
  file_path: string;
  mime_type?: string;
  uploaded_at: string;
}

export interface Session {
  id?: number;
  program_id: number;
  teacher_id?: number;
  date: string;
  status: SessionStatus;
}

export interface SessionAttendance {
  id?: number;
  session_id: number;
  employee_id: number;
  present: boolean;
  /** True when the agent was assigned at session creation. Assigned agents keep
   *  their row even when absent; non-assigned agents only have a row while present. */
  assigned: boolean;
}

export interface Teacher {
  id?: number;
  name: string;
  email?: string;
  phone?: string;
  is_external: boolean;
  employee_id?: number;
  is_active: boolean;
}

export interface TeacherProgram {
  id?: number;
  teacher_id: number;
  program_id: number;
}

// UTILITY
export interface SystemLog {
  id?: number;
  log_type: LogType;
  entity_type?: string;
  entity_id?: number;
  action: string;
  payload: string;
  timestamp: string;
}

export interface Configuration {
  id?: number;
  key: string;
  value: string;
}

// REQUESTS (Generic types for creation/update)
export type CreateRequest<T> = Omit<T, "id">;
export type UpdateRequest<T> = Partial<Omit<T, "id">>;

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
  department_id: number;
  is_active: boolean;
  created_at: string | null;
}

use serde::{Deserialize, Serialize};
use sqlx::{FromRow, types::Json};

// ============================================================
// ENUMS
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum Grade {
    Cadre,     // C
    Maitrise,  // M
    Execution, // E
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum AteStatus {
    None,     // not an ATE (or recurring-program employee)
    Active,   // works in dispatch
    Inactive, // works in a sub-department
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum TrainingCategory {
    Common,   // multiple departments share the same training event
    Specific, // single department only
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum AssignmentStatus {
    Planned,
    Ongoing,
    Completed,
    Cancelled,
    Reallocated,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum HistoryOutcome {
    Completed,
    Absent,
    Partial,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum SessionStatus {
    Scheduled,
    Completed,
    Cancelled,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, sqlx::Type)]
#[sqlx(rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum LogType {
    Import,
    Audit,
    Attendance,
    Reallocation,
}

// ============================================================
// CORE ORGANISATION
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Year {
    pub id: Option<i64>,
    pub value: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Department {
    pub id: Option<i64>,
    pub name: String,
}

/// Defines the per-diem rates used to calculate one employee's cost
/// contribution to any training assignment they are enrolled in.
#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct BudgetProfile {
    pub id: Option<i64>,
    pub name: String,
    pub mission_fee: f64,
    pub transport_fee: f64,
    pub max_days: i32,
    pub mission_per_night: bool,
    pub transport_per_night: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone, Default)]
pub struct EmployeeMetadata {
    pub job_title: Option<String>,
    pub birth_date: Option<String>,
    pub diploma: Option<String>,
    pub diploma_date: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Employee {
    pub id: Option<i64>,
    pub name: String,
    pub speciality: Option<String>,
    pub grade: Grade,
    pub department_id: Option<i64>,
    pub budget_profile_id: Option<i64>,
    pub ate_status: AteStatus,
    pub is_active: bool,
    pub start_date: Option<String>,
    pub sub_department: Option<String>,
    pub metadata: Option<Json<EmployeeMetadata>>,
}

// ============================================================
// TRAINING
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Training {
    pub id: Option<i64>,
    pub title: String,
    pub location: Option<String>,
    pub category: TrainingCategory,
    pub is_internal: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct TrainingAssignment {
    pub id: Option<i64>,
    pub training_id: i64,
    pub department_id: i64,
    pub year_id: i64,
    pub duration_days: i32,
    pub status: AssignmentStatus,
    pub is_reallocated: bool,
    pub budget_override: Option<f64>,
    pub notes: Option<String>,
    pub start_month: Option<i32>,
    pub end_date: Option<String>,
    pub realized_budget: Option<f64>,
    pub realized_cout_stage: Option<f64>,
    pub realized_frais_mission: Option<f64>,
    pub realized_frais_hebt_rest: Option<f64>,
    pub realized_frais_formation: Option<f64>,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct TrainingHistory {
    pub id: Option<i64>,
    pub employee_id: i64,
    pub assignment_id: i64,
    pub outcome: HistoryOutcome,
    pub completion_date: Option<String>,
}

// ============================================================
// RECURRING PROGRAMS
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct RecurringProgram {
    pub id: Option<i64>,
    pub name: String,
    pub target_group: String,
    pub hours: i32,
    pub recurrence_months: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct ProgramProgress {
    pub id: Option<i64>,
    pub employee_id: i64,
    pub program_id: i64,
    pub is_current: bool,
    pub expiry_date: Option<String>,
    pub hours_count: f64,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct SessionProof {
    pub id: Option<i64>,
    pub session_id: i64,
    pub file_path: String,
    pub mime_type: Option<String>,
    pub uploaded_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Session {
    pub id: Option<i64>,
    pub program_id: i64,
    pub teacher_id: Option<i64>,
    pub date: String,
    pub status: SessionStatus,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct SessionAttendance {
    pub id: Option<i64>,
    pub session_id: i64,
    pub employee_id: i64,
    pub present: bool,
    /// True when the agent was assigned at session creation. Assigned agents
    /// keep their row even when marked absent; non-assigned agents only have a
    /// row while present.
    #[serde(default)]
    pub assigned: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Teacher {
    pub id: Option<i64>,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub is_external: bool,
    pub employee_id: Option<i64>,
    pub is_active: bool,
}

/// Explicit assignment: this teacher is authorised to teach this program.
#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct TeacherProgram {
    pub id: Option<i64>,
    pub teacher_id: i64,
    pub program_id: i64,
}

// ============================================================
// WEB USERS (sub-department managers, read-only access)
// ============================================================

/// Full row — never sent to clients (contains password_hash).
#[derive(Debug, Clone, FromRow)]
pub struct WebUser {
    pub id: Option<i64>,
    pub username: String,
    pub password_hash: String,
    pub password_plain: String,
    pub department_id: i64,
    pub is_active: bool,
    pub created_at: Option<String>,
}

/// Safe view — password_hash stripped, password_plain included for admin display.
#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct WebUserView {
    pub id: Option<i64>,
    pub username: String,
    pub password_plain: String,
    pub department_id: i64,
    pub is_active: bool,
    pub created_at: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateWebUserRequest {
    pub username: String,
    pub password: String,
    pub department_id: i64,
}

#[derive(Debug, Deserialize)]
pub struct UpdateWebUserRequest {
    pub username: Option<String>,
    pub password: Option<String>,
    pub department_id: Option<i64>,
    pub is_active: Option<bool>,
}

// ============================================================
// BACKUP / RESTORE
// ============================================================

/// Full web_user row used exclusively for admin backup files.
#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct WebUserBackup {
    pub id: Option<i64>,
    pub username: String,
    pub password_hash: String,
    pub password_plain: String,
    pub department_id: i64,
    pub is_active: bool,
    pub created_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DbBackup {
    pub exported_at: String,
    pub version: String,
    pub years: Vec<Year>,
    pub departments: Vec<Department>,
    pub budget_profiles: Vec<BudgetProfile>,
    pub configurations: Vec<Configuration>,
    pub web_users: Vec<WebUserBackup>,
    pub employees: Vec<Employee>,
    pub trainings: Vec<Training>,
    pub recurring_programs: Vec<RecurringProgram>,
    pub teachers: Vec<Teacher>,
    pub teacher_programs: Vec<TeacherProgram>,
    pub training_assignments: Vec<TrainingAssignment>,
    pub training_histories: Vec<TrainingHistory>,
    pub sessions: Vec<Session>,
    pub session_proofs: Vec<SessionProof>,
    pub session_attendances: Vec<SessionAttendance>,
    pub program_progress: Vec<ProgramProgress>,
    pub system_logs: Vec<SystemLog>,
}

// ============================================================
// UTILITY
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct SystemLog {
    pub id: Option<i64>,
    pub log_type: LogType,
    pub entity_type: Option<String>,
    pub entity_id: Option<i64>,
    pub action: String,
    pub payload: String,
    pub timestamp: String,
}

#[derive(Debug, Serialize, Deserialize, Clone, FromRow)]
pub struct Configuration {
    pub id: Option<i64>,
    pub key: String,
    pub value: String,
}

use serde::{Deserialize, Serialize};

// ============================================================
// ENUMS
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum Grade {
    Cadre,     // C
    Maitrise,  // M
    Execution, // E
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum AteStatus {
    None,     // not an ATE (or recurring-program employee)
    Active,   // works in dispatch
    Inactive, // works in a sub-department
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum TrainingCategory {
    Common,   // multiple departments share the same training event
    Specific, // single department only
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum AssignmentStatus {
    Pending,
    Approved,
    Rejected,
    Completed,
    Urgent,
    Cancelled,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum HistoryOutcome {
    Completed,
    Absent,
    Partial,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum SessionStatus {
    Scheduled,
    Completed,
    Cancelled,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
pub enum LogType {
    Import,
    Audit,
    Attendance,
    Reallocation,
}

// ============================================================
// CORE ORGANISATION
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Year {
    pub id: Option<i64>,
    pub value: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Department {
    pub id: Option<i64>,
    pub name: String,
}

/// Defines the per-diem rates used to calculate one employee's cost
/// contribution to any training assignment they are enrolled in.
///
/// Formula:
///   effective_days = min(assignment.duration_days, max_days)
///   cost = (mission_fee + transport_fee) × effective_days
///
/// The _per_night flags switch the billing unit from days to nights.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct BudgetProfile {
    pub id: Option<i64>,
    pub name: String,              // e.g. "Cadre déplacement", "Exécution local"
    pub mission_fee: f64,          // daily/nightly mission allowance
    pub transport_fee: f64,        // transport allowance
    pub max_days: i32,             // billing ceiling
    pub mission_per_night: bool,
    pub transport_per_night: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Employee {
    pub id: Option<i64>,
    pub name: String,
    pub speciality: Option<String>,
    pub grade: Grade,
    pub department_id: Option<i64>,     // → Department
    pub budget_profile_id: Option<i64>, // → BudgetProfile
    pub ate_status: AteStatus,
    pub is_active: bool,
    pub start_date: Option<String>,
}

// ============================================================
// TRAINING — department-level budget planning
//
// A Training is a course that departments plan for their
// employees each year. It is always treated as a one-time
// event within a planning year. Budget is the sum of all
// enrolled employees' BudgetProfile costs.
//
// COMMON  → multiple departments each create their own
//           TrainingAssignment for the same Training.
//           Total training budget = sum of all assignments.
// SPECIFIC → only one department runs this training.
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Training {
    pub id: Option<i64>,
    pub title: String,
    pub location: Option<String>,
    pub category: TrainingCategory,
    pub is_internal: bool,
}

/// One department's instance of a Training in a given Year.
/// Budget is computed at runtime from enrolled employees'
/// BudgetProfiles — not stored here.
/// budget_override is available for manual corrections.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TrainingAssignment {
    pub id: Option<i64>,
    pub training_id: i64,   // → Training
    pub department_id: i64, // → Department
    pub year_id: i64,       // → Year
    pub duration_days: i32,
    pub status: AssignmentStatus,
    pub is_reallocated: bool,
    pub budget_override: Option<f64>,
    pub notes: Option<String>,
}

/// One employee's attendance record for a specific TrainingAssignment.
/// outcome is what actually happened (completed, absent, partial).
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TrainingHistory {
    pub id: Option<i64>,
    pub employee_id: i64,   // → Employee
    pub assignment_id: i64, // → TrainingAssignment
    pub outcome: HistoryOutcome,
    pub completion_date: Option<String>,
}

// ============================================================
// RECURRING PROGRAMS — per-employee certification tracking
//
// A RecurringProgram is any certification that:
//   - belongs to a specific group of employees (ATEs today,
//     other groups in the future)
//   - expires per individual after recurrence_months
//   - is delivered through scheduled Sessions
//   - requires tracking at the individual level, not dept level
//
// target_group identifies which employee group this applies to.
// "ATE" is the first — others can be added without schema change.
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct RecurringProgram {
    pub id: Option<i64>,
    pub name: String,
    pub target_group: String,   // e.g. "ATE", "SECURITY", "MEDICAL"
    pub hours: i32,
    pub recurrence_months: i32, // certification validity (e.g. 36 for ATE)
}

/// Records the current certification status of one employee
/// for one RecurringProgram.
/// expiry_date is stored explicitly to avoid recomputing on every query.
/// When an employee completes a new session cycle, this row is updated
/// (not duplicated) — only the latest certification matters here.
/// Full history is derivable from SessionAttendance if ever needed.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProgramCertification {
    pub id: Option<i64>,
    pub employee_id: i64,           // → Employee
    pub program_id: i64,            // → RecurringProgram
    pub last_completion_date: String,
    pub expiry_date: String,        // last_completion_date + recurrence_months
    pub is_current: bool,           // false when expired or not yet completed
}

/// A scheduled class for a RecurringProgram.
/// A program may span multiple sessions (e.g. 3-day course = 3 rows).
/// session_order tracks the sequence within a delivery cycle.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Session {
    pub id: Option<i64>,
    pub program_id: i64,         // → RecurringProgram
    pub teacher_id: Option<i64>, // → Teacher (optional until assigned)
    pub date: String,
    pub duration_minutes: i32,
    pub status: SessionStatus,
    pub session_order: i32,
}

/// Junction table: which employees attended a session and were they present.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SessionAttendance {
    pub id: Option<i64>,
    pub session_id: i64,  // → Session
    pub employee_id: i64, // → Employee
    pub present: bool,
}

/// A teacher for recurring program sessions.
/// Can be an internal employee (certified ATE or equivalent)
/// or an external instructor.
/// When is_external = false, employee_id must be populated.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Teacher {
    pub id: Option<i64>,
    pub name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub is_external: bool,
    pub employee_id: Option<i64>, // → Employee (only when is_external = false)
    pub is_active: bool,
}

// ============================================================
// UTILITY
// ============================================================

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SystemLog {
    pub id: Option<i64>,
    pub log_type: LogType,
    pub entity_type: Option<String>,
    pub entity_id: Option<i64>,
    pub action: String,
    pub payload: String, // JSON — intentionally flexible for audit trail
    pub timestamp: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Configuration {
    pub id: Option<i64>,
    pub key: String,
    pub value: String,
}

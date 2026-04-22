import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import ExcelImporter, { type ColumnDef } from "../components/ExcelImporter";
import { api } from "../lib/api";

// ─── Column definitions ─────────────────────────────────────────────────────

const departmentCols: ColumnDef[] = [
  { key: "name", header: "name", required: true, type: "text" },
];

const budgetProfileCols: ColumnDef[] = [
  { key: "name",               header: "name",               required: true,  type: "text" },
  { key: "mission_fee",        header: "mission_fee",         required: true,  type: "number" },
  { key: "transport_fee",      header: "transport_fee",       required: true,  type: "number" },
  { key: "max_days",           header: "max_days",            required: true,  type: "number" },
  { key: "mission_per_night",  header: "mission_per_night",   required: true,  type: "boolean" },
  { key: "transport_per_night",header: "transport_per_night", required: true,  type: "boolean" },
];

const yearCols: ColumnDef[] = [
  { key: "value", header: "value", required: true, type: "number" },
];

const employeeCols: ColumnDef[] = [
  { key: "name",              header: "name",              required: true,  type: "text" },
  { key: "grade",             header: "grade",             required: true,  type: "enum",
    enumValues: ["cadre", "maitrise", "execution"] },
  { key: "ate_status",        header: "ate_status",        required: true,  type: "enum",
    enumValues: ["none", "active", "inactive"] },
  { key: "is_active",         header: "is_active",         required: true,  type: "boolean" },
  { key: "speciality",        header: "speciality",        required: false, type: "text" },
  { key: "department_id",     header: "department_id",     required: false, type: "number" },
  { key: "budget_profile_id", header: "budget_profile_id", required: false, type: "number" },
  { key: "start_date",        header: "start_date",        required: false, type: "date" },
];

const trainingCols: ColumnDef[] = [
  { key: "title",       header: "title",       required: true,  type: "text" },
  { key: "category",    header: "category",    required: true,  type: "enum",
    enumValues: ["common", "specific"] },
  { key: "is_internal", header: "is_internal", required: true,  type: "boolean" },
  { key: "location",    header: "location",    required: false, type: "text" },
];

const assignmentCols: ColumnDef[] = [
  { key: "training_id",    header: "training_id",   required: true,  type: "number" },
  { key: "department_id",  header: "department_id", required: true,  type: "number" },
  { key: "year_id",        header: "year_id",       required: true,  type: "number" },
  { key: "duration_days",  header: "duration_days", required: true,  type: "number" },
  { key: "status",         header: "status",        required: true,  type: "enum",
    enumValues: ["pending", "approved", "rejected", "completed", "urgent", "cancelled"] },
  { key: "is_reallocated", header: "is_reallocated",required: true,  type: "boolean" },
  { key: "budget_override",header: "budget_override",required: false, type: "number" },
  { key: "notes",          header: "notes",         required: false, type: "text" },
];

const historyCols: ColumnDef[] = [
  { key: "employee_id",    header: "employee_id",   required: true,  type: "number" },
  { key: "assignment_id",  header: "assignment_id", required: true,  type: "number" },
  { key: "outcome",        header: "outcome",       required: true,  type: "enum",
    enumValues: ["completed", "absent", "partial"] },
  { key: "completion_date",header: "completion_date",required: false, type: "date" },
];

const programCols: ColumnDef[] = [
  { key: "name",              header: "name",              required: true, type: "text" },
  { key: "target_group",      header: "target_group",      required: true, type: "text" },
  { key: "hours",             header: "hours",             required: true, type: "number" },
  { key: "recurrence_months", header: "recurrence_months", required: true, type: "number" },
];

const teacherCols: ColumnDef[] = [
  { key: "name",        header: "name",        required: true,  type: "text" },
  { key: "is_external", header: "is_external", required: true,  type: "boolean" },
  { key: "is_active",   header: "is_active",   required: true,  type: "boolean" },
  { key: "email",       header: "email",       required: false, type: "text" },
  { key: "phone",       header: "phone",       required: false, type: "text" },
  { key: "employee_id", header: "employee_id", required: false, type: "number" },
];

const sessionCols: ColumnDef[] = [
  { key: "program_id",       header: "program_id",       required: true,  type: "number" },
  { key: "date",             header: "date",             required: true,  type: "date" },
  { key: "duration_minutes", header: "duration_minutes", required: true,  type: "number" },
  { key: "session_order",    header: "session_order",    required: true,  type: "number" },
  { key: "status",           header: "status",           required: true,  type: "enum",
    enumValues: ["scheduled", "completed", "cancelled"] },
  { key: "teacher_id",       header: "teacher_id",       required: false, type: "number" },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface ImportGroup {
  label: string;
  items: {
    entityName: string;
    icon: string;
    columns: ColumnDef[];
    createFn: (data: Record<string, unknown>) => Promise<unknown>;
    invalidateKey: string;
  }[];
}

const Dashboard: React.FC = () => {
  const qc = useQueryClient();

  const invalidate = (key: string) => qc.invalidateQueries({ queryKey: [key] });

  const groups: ImportGroup[] = [
    {
      label: "Foundation",
      items: [
        {
          entityName: "Departments", icon: "🏢",
          columns: departmentCols,
          createFn: (d) => api.departments.create(d as never),
          invalidateKey: "departments",
        },
        {
          entityName: "Budget Profiles", icon: "💰",
          columns: budgetProfileCols,
          createFn: (d) => api.budgetProfiles.create(d as never),
          invalidateKey: "budget-profiles",
        },
        {
          entityName: "Years", icon: "📅",
          columns: yearCols,
          createFn: (d) => api.years.create(d as never),
          invalidateKey: "years",
        },
      ],
    },
    {
      label: "Personnel",
      items: [
        {
          entityName: "Employees", icon: "👤",
          columns: employeeCols,
          createFn: (d) => api.employees.create(d as never),
          invalidateKey: "employees",
        },
        {
          entityName: "Teachers", icon: "🎓",
          columns: teacherCols,
          createFn: (d) => api.teachers.create(d as never),
          invalidateKey: "teachers",
        },
      ],
    },
    {
      label: "Training",
      items: [
        {
          entityName: "Trainings", icon: "📋",
          columns: trainingCols,
          createFn: (d) => api.trainings.create(d as never),
          invalidateKey: "trainings",
        },
        {
          entityName: "Training Assignments", icon: "📌",
          columns: assignmentCols,
          createFn: (d) => api.trainingAssignments.create(d as never),
          invalidateKey: "training-assignments",
        },
        {
          entityName: "Training Histories", icon: "📊",
          columns: historyCols,
          createFn: (d) => api.trainingHistories.create(d as never),
          invalidateKey: "training-histories",
        },
      ],
    },
    {
      label: "ATE & Recurring Programs",
      items: [
        {
          entityName: "Recurring Programs", icon: "🔄",
          columns: programCols,
          createFn: (d) => api.recurringPrograms.create(d as never),
          invalidateKey: "recurring-programs",
        },
        {
          entityName: "Sessions", icon: "🗓",
          columns: sessionCols,
          createFn: (d) => api.sessions.create(d as never),
          invalidateKey: "sessions",
        },
      ],
    },
  ];

  return (
    <div className="page dashboard-import">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Data Import</h1>
        <p className="dashboard-desc">
          Upload Excel files to populate the system. Download a template for any entity,
          fill it in, then drop it back to import. Columns marked <span className="required-star">*</span> are required.
        </p>
      </div>

      {groups.map((group) => (
        <section key={group.label} className="import-group">
          <h2 className="import-group-label">{group.label}</h2>
          <div className="importers-grid">
            {group.items.map((item) => (
              <ExcelImporter
                key={item.entityName}
                entityName={item.entityName}
                icon={item.icon}
                columns={item.columns}
                createFn={item.createFn}
                onSuccess={() => invalidate(item.invalidateKey)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default Dashboard;

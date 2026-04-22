import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./components/Layout";
import ModelPage from "./components/ModelPage";
import "./App.css";
import { api } from "./lib/api";
import type { 
  Year, Department, BudgetProfile, Employee, Configuration,
  Training, TrainingAssignment, TrainingHistory,
  RecurringProgram, ProgramCertification, Session, SessionAttendance, Teacher,
  SystemLog
} from "@hify/shared";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/years" replace />} />
            
            {/* CORE */}
            <Route path="/years" element={
              <ModelPage<Year> 
                title="Year" resource="years" apiMethods={api.years}
                columns={[{ header: "ID", accessor: "id" }, { header: "Value", accessor: "value" }]}
                fields={[{ name: "value", label: "Year Value", type: "number" }]}
              />
            } />
            
            <Route path="/departments" element={
              <ModelPage<Department> 
                title="Department" resource="departments" apiMethods={api.departments}
                columns={[{ header: "ID", accessor: "id" }, { header: "Name", accessor: "name" }]}
                fields={[{ name: "name", label: "Name", type: "text" }]}
              />
            } />

            <Route path="/budget-profiles" element={
              <ModelPage<BudgetProfile> 
                title="Budget Profile" resource="budget-profiles" apiMethods={api.budgetProfiles}
                columns={[
                  { header: "ID", accessor: "id" }, { header: "Name", accessor: "name" },
                  { header: "Mission Fee", accessor: "mission_fee" }, { header: "Transport Fee", accessor: "transport_fee" }
                ]}
                fields={[
                  { name: "name", label: "Name", type: "text" },
                  { name: "mission_fee", label: "Mission Fee", type: "number" },
                  { name: "transport_fee", label: "Transport Fee", type: "number" },
                  { name: "max_days", label: "Max Days", type: "number" },
                  { name: "mission_per_night", label: "Mission Per Night", type: "boolean" },
                  { name: "transport_per_night", label: "Transport Per Night", type: "boolean" },
                ]}
              />
            } />

            <Route path="/employees" element={
              <ModelPage<Employee> 
                title="Employee" resource="employees" apiMethods={api.employees}
                columns={[
                  { header: "ID", accessor: "id" }, { header: "Name", accessor: "name" },
                  { header: "Grade", accessor: "grade" }, { header: "Active", accessor: (e) => e.is_active ? "Yes" : "No" }
                ]}
                fields={[
                  { name: "name", label: "Name", type: "text" },
                  { name: "speciality", label: "Speciality", type: "text" },
                  { name: "grade", label: "Grade", type: "select", options: [
                    { label: "Cadre", value: "cadre" }, { label: "Maitrise", value: "maitrise" }, { label: "Execution", value: "execution" }
                  ]},
                  { name: "department_id", label: "Department ID", type: "number" },
                  { name: "budget_profile_id", label: "Budget Profile ID", type: "number" },
                  { name: "ate_status", label: "ATE Status", type: "select", options: [
                    { label: "None", value: "none" }, { label: "Active", value: "active" }, { label: "Inactive", value: "inactive" }
                  ]},
                  { name: "is_active", label: "Active", type: "boolean" },
                  { name: "start_date", label: "Start Date", type: "date" },
                ]}
              />
            } />

            <Route path="/configurations" element={
              <ModelPage<Configuration> 
                title="Configuration" resource="configurations" apiMethods={api.configurations}
                columns={[{ header: "ID", accessor: "id" }, { header: "Key", accessor: "key" }, { header: "Value", accessor: "value" }]}
                fields={[{ name: "key", label: "Key", type: "text" }, { name: "value", label: "Value", type: "text" }]}
              />
            } />

            {/* TRAINING */}
            <Route path="/trainings" element={
              <ModelPage<Training> 
                title="Training" resource="trainings" apiMethods={api.trainings}
                columns={[{ header: "ID", accessor: "id" }, { header: "Title", accessor: "title" }, { header: "Location", accessor: "location" }]}
                fields={[
                  { name: "title", label: "Title", type: "text" },
                  { name: "location", label: "Location", type: "text" },
                  { name: "category", label: "Category", type: "select", options: [
                    { label: "Common", value: "common" }, { label: "Specific", value: "specific" }
                  ]},
                  { name: "is_internal", label: "Internal", type: "boolean" },
                ]}
              />
            } />

            <Route path="/training-assignments" element={
              <ModelPage<TrainingAssignment> 
                title="Training Assignment" resource="training-assignments" apiMethods={api.trainingAssignments}
                columns={[
                  { header: "ID", accessor: "id" }, { header: "Training ID", accessor: "training_id" },
                  { header: "Duration (Days)", accessor: "duration_days" }, { header: "Status", accessor: "status" }
                ]}
                fields={[
                  { name: "training_id", label: "Training ID", type: "number" },
                  { name: "department_id", label: "Department ID", type: "number" },
                  { name: "year_id", label: "Year ID", type: "number" },
                  { name: "duration_days", label: "Duration Days", type: "number" },
                  { name: "status", label: "Status", type: "select", options: [
                    { label: "Pending", value: "pending" }, { label: "Approved", value: "approved" },
                    { label: "Rejected", value: "rejected" }, { label: "Completed", value: "completed" }
                  ]},
                  { name: "is_reallocated", label: "Reallocated", type: "boolean" },
                ]}
              />
            } />

            <Route path="/training-histories" element={
              <ModelPage<TrainingHistory> 
                title="Training History" resource="training-histories" apiMethods={api.trainingHistories}
                columns={[{ header: "ID", accessor: "id" }, { header: "Employee ID", accessor: "employee_id" }, { header: "Outcome", accessor: "outcome" }]}
                fields={[
                  { name: "employee_id", label: "Employee ID", type: "number" },
                  { name: "assignment_id", label: "Assignment ID", type: "number" },
                  { name: "outcome", label: "Outcome", type: "select", options: [
                    { label: "Completed", value: "completed" }, { label: "Absent", value: "absent" }, { label: "Partial", value: "partial" }
                  ]},
                  { name: "completion_date", label: "Completion Date", type: "date" },
                ]}
              />
            } />

            {/* RECURRING */}
            <Route path="/recurring-programs" element={
              <ModelPage<RecurringProgram> 
                title="Recurring Program" resource="recurring-programs" apiMethods={api.recurringPrograms}
                columns={[{ header: "ID", accessor: "id" }, { header: "Name", accessor: "name" }, { header: "Target Group", accessor: "target_group" }]}
                fields={[
                  { name: "name", label: "Name", type: "text" },
                  { name: "target_group", label: "Target Group", type: "text" },
                  { name: "hours", label: "Hours", type: "number" },
                  { name: "recurrence_months", label: "Recurrence (Months)", type: "number" },
                ]}
              />
            } />

            <Route path="/program-certifications" element={
              <ModelPage<ProgramCertification> 
                title="Program Certification" resource="program-certifications" apiMethods={api.programCertifications}
                columns={[{ header: "ID", accessor: "id" }, { header: "Employee ID", accessor: "employee_id" }, { header: "Expiry", accessor: "expiry_date" }]}
                fields={[
                  { name: "employee_id", label: "Employee ID", type: "number" },
                  { name: "program_id", label: "Program ID", type: "number" },
                  { name: "last_completion_date", label: "Last Completion", type: "date" },
                  { name: "expiry_date", label: "Expiry Date", type: "date" },
                  { name: "is_current", label: "Current", type: "boolean" },
                ]}
              />
            } />

            <Route path="/sessions" element={
              <ModelPage<Session> 
                title="Session" resource="sessions" apiMethods={api.sessions}
                columns={[{ header: "ID", accessor: "id" }, { header: "Program ID", accessor: "program_id" }, { header: "Date", accessor: "date" }]}
                fields={[
                  { name: "program_id", label: "Program ID", type: "number" },
                  { name: "teacher_id", label: "Teacher ID", type: "number" },
                  { name: "date", label: "Date", type: "date" },
                  { name: "duration_minutes", label: "Duration (Min)", type: "number" },
                  { name: "status", label: "Status", type: "select", options: [
                    { label: "Scheduled", value: "scheduled" }, { label: "Completed", value: "completed" }, { label: "Cancelled", value: "cancelled" }
                  ]},
                  { name: "session_order", label: "Order", type: "number" },
                ]}
              />
            } />

            <Route path="/session-attendances" element={
              <ModelPage<SessionAttendance> 
                title="Session Attendance" resource="session-attendances" apiMethods={api.sessionAttendances}
                columns={[{ header: "ID", accessor: "id" }, { header: "Session ID", accessor: "session_id" }, { header: "Present", accessor: (a) => a.present ? "Yes" : "No" }]}
                fields={[
                  { name: "session_id", label: "Session ID", type: "number" },
                  { name: "employee_id", label: "Employee ID", type: "number" },
                  { name: "present", label: "Present", type: "boolean" },
                ]}
              />
            } />

            <Route path="/teachers" element={
              <ModelPage<Teacher> 
                title="Teacher" resource="teachers" apiMethods={api.teachers}
                columns={[{ header: "ID", accessor: "id" }, { header: "Name", accessor: "name" }, { header: "External", accessor: (t) => t.is_external ? "Yes" : "No" }]}
                fields={[
                  { name: "name", label: "Name", type: "text" },
                  { name: "email", label: "Email", type: "text" },
                  { name: "phone", label: "Phone", type: "text" },
                  { name: "is_external", label: "External", type: "boolean" },
                  { name: "employee_id", label: "Employee ID", type: "number" },
                  { name: "is_active", label: "Active", type: "boolean" },
                ]}
              />
            } />

            <Route path="/system-logs" element={
              <ModelPage<SystemLog> 
                title="System Log" resource="system-logs" apiMethods={api.systemLogs}
                columns={[{ header: "ID", accessor: "id" }, { header: "Action", accessor: "action" }, { header: "Timestamp", accessor: "timestamp" }]}
                fields={[
                  { name: "log_type", label: "Log Type", type: "select", options: [
                    { label: "Import", value: "import" }, { label: "Audit", value: "audit" }, { label: "Attendance", value: "attendance" }, { label: "Reallocation", value: "reallocation" }
                  ]},
                  { name: "action", label: "Action", type: "text" },
                  { name: "payload", label: "Payload (JSON)", type: "text" },
                  { name: "timestamp", label: "Timestamp", type: "date" },
                ]}
              />
            } />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;

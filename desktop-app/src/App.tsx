import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./components/Layout";
import "./App.css";

// Pages
import Dashboard from "./pages/Dashboard";
import DepartmentsPage from "./pages/DepartmentsPage";
import TrainingsPage from "./pages/TrainingsPage";
import PersonnelPage from "./pages/PersonnelPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import LogsPage from "./pages/LogsPage";

// ATE Pages
import ATEDashboard from "./pages/ATE/ATEDashboard";
import ModulesPage from "./pages/ATE/ModulesPage";
import TeachersPage from "./pages/ATE/TeachersPage";
import SessionsPage from "./pages/ATE/SessionsPage";

// Profile Pages
import DepartmentProfile from "./pages/profiles/DepartmentProfile";
import TrainingProfile from "./pages/profiles/TrainingProfile";
import PersonnelProfile from "./pages/profiles/PersonnelProfile";
import ModuleProfile from "./pages/profiles/ModuleProfile";

// Action Pages
import BudgetReallocation from "./pages/actions/BudgetReallocation";
import FormationAssignment from "./pages/actions/FormationAssignment";
import WebUsersPage from "./pages/WebUsersPage";

// Legacy/Internal Models
import ModelPage from "./components/ModelPage";
import { api } from "./lib/api";
import type { 
  Year, BudgetProfile, Configuration,
  TrainingAssignment, TrainingHistory,
  ProgramProgress, SessionAttendance, SessionProof
} from "@hify/shared";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            
            {/* Main Pages */}
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/departments/:id" element={<DepartmentProfile />} />
            <Route path="/trainings" element={<TrainingsPage />} />
            <Route path="/trainings/:id" element={<TrainingProfile />} />
            <Route path="/personnel" element={<PersonnelPage />} />
            <Route path="/personnel/:id" element={<PersonnelProfile />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/logs" element={<LogsPage />} />

            {/* ATE */}
            <Route path="/ate" element={<ATEDashboard />} />
            <Route path="/ate/modules" element={<ModulesPage />} />
            <Route path="/ate/modules/:id" element={<ModuleProfile />} />
            <Route path="/ate/teachers" element={<TeachersPage />} />
            <Route path="/ate/sessions" element={<SessionsPage />} />

            {/* Action Pages */}
            <Route path="/budget-reallocation" element={<BudgetReallocation />} />
            <Route path="/formation-assignment" element={<FormationAssignment />} />

            {/* Web User Management */}
            <Route path="/web-users" element={<WebUsersPage />} />

            {/* Internal/Legacy Routes (Optional, can be linked from other pages) */}
            <Route path="/years" element={
              <ModelPage<Year> 
                title="Year" resource="years" apiMethods={api.years}
                columns={[{ header: "ID", accessor: "id" }, { header: "Value", accessor: "value" }]}
                fields={[{ name: "value", label: "Year Value", type: "number" }]}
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
            <Route path="/configurations" element={
              <ModelPage<Configuration> 
                title="Configuration" resource="configurations" apiMethods={api.configurations}
                columns={[{ header: "ID", accessor: "id" }, { header: "Key", accessor: "key" }, { header: "Value", accessor: "value" }]}
                fields={[{ name: "key", label: "Key", type: "text" }, { name: "value", label: "Value", type: "text" }]}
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
            <Route path="/program-progress" element={
              <ModelPage<ProgramProgress>
                title="Program Progress" resource="program-progress" apiMethods={api.programProgress}
                columns={[
                  { header: "ID", accessor: "id" },
                  { header: "Employee ID", accessor: "employee_id" },
                  { header: "Program ID", accessor: "program_id" },
                  { header: "Hours", accessor: "hours_count" },
                  { header: "Current", accessor: (p) => p.is_current ? "Yes" : "No" },
                  { header: "Expiry", accessor: "expiry_date" },
                ]}
                fields={[
                  { name: "employee_id", label: "Employee ID", type: "number" },
                  { name: "program_id", label: "Program ID", type: "number" },
                  { name: "hours_count", label: "Hours Count", type: "number" },
                  { name: "is_current", label: "Current", type: "boolean" },
                  { name: "expiry_date", label: "Expiry Date", type: "date" },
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
            <Route path="/session-proofs" element={
              <ModelPage<SessionProof>
                title="Session Proof" resource="session-proofs" apiMethods={api.sessionProofs}
                columns={[
                  { header: "ID", accessor: "id" },
                  { header: "Session ID", accessor: "session_id" },
                  { header: "File", accessor: "file_path" },
                  { header: "Uploaded", accessor: "uploaded_at" },
                ]}
                fields={[
                  { name: "session_id", label: "Session ID", type: "number" },
                  { name: "file_path", label: "File Path", type: "text" },
                  { name: "mime_type", label: "MIME Type", type: "text" },
                  { name: "uploaded_at", label: "Uploaded At", type: "date" },
                ]}
              />
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;

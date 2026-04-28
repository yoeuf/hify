import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Component, type ReactNode } from "react";
import Layout from "./components/layout/Layout";
import { ToastProvider } from "./components/ui/toast-tsx";
import "./App.css";

// New structure (organized by feature)
import NavigationHub from "./pages/dashboard/NavigationHub";
import Dashboard from "./pages/dashboard/Dashboard";
import Budget from "./pages/finance/Budget";
import DepartmentsOverview from "./pages/departments/DepartmentsOverview";
import DepartmentDetail from "./pages/departments/DepartmentDetail";
import Employees from "./pages/employees/EmployeesOverview";
import EmployeeProfile from "./pages/employees/EmployeeDetail";
import ATE from "./pages/ate/ATEOverview";
import ATEBudget from "./pages/ate/ATEBudget";
import ATETeachers from "./pages/ate/TeachersOverview";
import TeacherProfile from "./pages/ate/TeacherDetail";
import ATESessions from "./pages/ate/Sessions";
import ATESessionDetail from "./pages/ate/SessionDetail";
import Realisation from "./pages/realisation/RealisationOverview";
import RealisationMonth from "./pages/realisation/Month";
import RealisationTrimester from "./pages/realisation/Trimester";
import RealisationSemester from "./pages/realisation/Semester";
import RealisationYear from "./pages/realisation/Year";
import RealisationCostume from "./pages/realisation/Costume";
import SettingsPage from "./pages/settings/Settings";
import UILib from "./pages/settings/UILib";
import ManageWebApp from "./pages/settings/ManageWebApp";
import BudgetProfiles from "./pages/settings/BudgetProfiles";
import LoginPage from "./pages/auth/LoginPage";
import DataImport from "./pages/data-import/DataImport";
import ReportsPage from "./pages/reports/ReportsOverview";
import { useAuthStore } from "./store/auth";



const queryClient = new QueryClient();

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', color: 'red', background: '#fff', height: '100vh', overflow: 'auto' }}>
          <h1>Something went wrong.</h1>
          <pre>{this.state.error?.toString()}</pre>
          <pre>{this.state.error?.stack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const token = useAuthStore((s) => s.token);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route element={token ? <Outlet /> : <Navigate to="/login" replace />}>
            {/* Hub is outside the standard sidebar layout */}
            <Route path="/" element={<NavigationHub />} />

            {/* Internal pages use the sidebar layout */}
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/budget" element={<Budget />} />
              <Route path="/departments" element={<DepartmentsOverview />} />
              <Route path="/departments/:id" element={<DepartmentDetail />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/personnel/:id" element={<EmployeeProfile />} />
              <Route path="/ate" element={<ATE />} />
              <Route path="/ate/budget" element={<ATEBudget />} />
              <Route path="/ate/teachers" element={<ATETeachers />} />
              <Route path="/ate/teachers/:id" element={<TeacherProfile />} />
              <Route path="/ate/sessions" element={<ATESessions />} />
              <Route path="/ate/sessions/:id" element={<ATESessionDetail />} />
              <Route path="/realisation" element={<Realisation />} />
              <Route path="/realisation/month" element={<RealisationMonth />} />
              <Route path="/realisation/trimester" element={<RealisationTrimester />} />
              <Route path="/realisation/semester" element={<RealisationSemester />} />
              <Route path="/realisation/year" element={<RealisationYear />} />
              <Route path="/realisation/costume" element={<RealisationCostume />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/settings/uilib" element={<UILib />} />
              <Route path="/settings/webapp" element={<ManageWebApp />} />
              <Route path="/settings/budget-profiles" element={<BudgetProfiles />} />
              <Route path="/import" element={<DataImport />} />
              <Route path="/reports" element={<ReportsPage />} />


            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider position="bottom-right">
        <AppContent />
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;

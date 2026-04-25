import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, Component, type ReactNode } from "react";
import Layout from "./components/Layout";
import GlobeLoader from "./components/GlobeLoader";
import { ToastContainer } from "@hify/ui";
import "./App.css";

// New structure (blank pages during redesign)
import NavigationHub from "./pages/NavigationHub";
import Dashboard from "./pages/Dashboard";
import Budget from "./pages/Budget";
import DepartmentsOverview from "./pages/DepartmentsOverview";
import DepartmentDetail from "./pages/DepartmentDetail";
import Employees from "./pages/Employees";
import EmployeeProfile from "./pages/EmployeeProfile";
import ATE from "./pages/ATE";
import ATEBudget from "./pages/ate/Budget";
import ATETeachers from "./pages/ate/Teachers";
import TeacherProfile from "./pages/ate/TeacherProfile";
import ATEEmployees from "./pages/ate/Employees";
import Realisation from "./pages/Realisation";
import RealisationMonth from "./pages/realisation/Month";
import RealisationTrimester from "./pages/realisation/Trimester";
import RealisationSemester from "./pages/realisation/Semester";
import RealisationYear from "./pages/realisation/Year";
import RealisationCostume from "./pages/realisation/Costume";
import SettingsPage from "./pages/SettingsPage";
import LoginPage from "./pages/LoginPage";
import DataImport from "./pages/DataImport";
import ReportsPage from "./pages/ReportsPage";
import TrainingsPage from "./pages/TrainingsPage";
import { useAuthStore } from "./store/auth";

// Kept around
import ShowcasePage from "./pages/ShowcasePage";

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
              <Route path="/ate/employees" element={<ATEEmployees />} />
              <Route path="/realisation" element={<Realisation />} />
              <Route path="/realisation/month" element={<RealisationMonth />} />
              <Route path="/realisation/trimester" element={<RealisationTrimester />} />
              <Route path="/realisation/semester" element={<RealisationSemester />} />
              <Route path="/realisation/year" element={<RealisationYear />} />
              <Route path="/realisation/costume" element={<RealisationCostume />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/import" element={<DataImport />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/trainings" element={<TrainingsPage />} />
              <Route path="/showcase" element={<ShowcasePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <ToastContainer />
    </QueryClientProvider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;

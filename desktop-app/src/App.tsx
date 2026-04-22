import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, Component, type ReactNode } from "react";
import Layout from "./components/Layout";
import GlobeLoader from "./components/GlobeLoader";
import { ToastContainer } from "@hify/ui";
import "./App.css";

// Pages
import Dashboard from "./pages/Dashboard";
import DepartmentsPage from "./pages/DepartmentsPage";
import TrainingsPage from "./pages/TrainingsPage";
import PersonnelPage from "./pages/PersonnelPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import LogsPage from "./pages/LogsPage";
import UITweaks from "./pages/UITweaks";
import DataImport from "./pages/DataImport";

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

// Legacy/Internal Models
import ModelPage from "./components/ModelPage";
import { api } from "./lib/api";
import type { Year } from "@hify/shared";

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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div style={{ 
        height: '100vh', 
        width: '100vw', 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        background: '#f4f1ec',
        gap: '20px'
      }}>
        <GlobeLoader />
        <div style={{ 
          fontFamily: 'Inter, sans-serif', 
          color: '#1c1a18', 
          fontWeight: 500,
          letterSpacing: '2px',
          fontSize: '14px'
        }}>HIFY ADMIN</div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/departments/:id" element={<DepartmentProfile />} />
            <Route path="/trainings" element={<TrainingsPage />} />
            <Route path="/trainings/:id" element={<TrainingProfile />} />
            <Route path="/personnel" element={<PersonnelPage />} />
            <Route path="/personnel/:id" element={<PersonnelProfile />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/logs" element={<LogsPage />} />
            <Route path="/ui-tweaks" element={<UITweaks />} />
            <Route path="/import" element={<DataImport />} />

            <Route path="/ate" element={<ATEDashboard />} />
            <Route path="/ate/modules" element={<ModulesPage />} />
            <Route path="/ate/modules/:id" element={<ModuleProfile />} />
            <Route path="/ate/teachers" element={<TeachersPage />} />
            <Route path="/ate/sessions" element={<SessionsPage />} />

            <Route path="/budget-reallocation" element={<BudgetReallocation />} />
            <Route path="/formation-assignment" element={<FormationAssignment />} />

            <Route path="/years" element={
              <ModelPage<Year> 
                title="Year" resource="years" apiMethods={api.years}
                columns={[{ header: "ID", accessor: "id" }, { header: "Value", accessor: "value" }]}
                fields={[{ name: "value", label: "Year Value", type: "number" }]}
              />
            } />
            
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

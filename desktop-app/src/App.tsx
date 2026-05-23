import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Component, type ReactNode, lazy, Suspense, useEffect } from "react";
import Layout from "./components/layout/Layout";
import { ToastProvider } from "./components/ui/toast-tsx";
import "./App.css";
import { useAuthStore } from "./store/auth";
import { useSettingsStore } from "./store/settings";
import { TranslationProvider } from "l_i18n";
import { TRANSLATION_CONFIG, MODULES } from "../i18n/lt.config";

const NavigationHub   = lazy(() => import("./pages/dashboard/NavigationHub"));
const Dashboard       = lazy(() => import("./pages/dashboard/Dashboard"));
const Budget          = lazy(() => import("./pages/finance/Budget"));
const DepartmentsOverview = lazy(() => import("./pages/departments/DepartmentsOverview"));
const DepartmentDetail    = lazy(() => import("./pages/departments/DepartmentDetail"));
const Employees       = lazy(() => import("./pages/employees/EmployeesOverview"));
const EmployeeProfile = lazy(() => import("./pages/employees/EmployeeDetail"));
const ATE             = lazy(() => import("./pages/ate/ATEOverview"));
const ATEBudget       = lazy(() => import("./pages/ate/ATEBudget"));
const ATETeachers     = lazy(() => import("./pages/ate/TeachersOverview"));
const TeacherProfile  = lazy(() => import("./pages/ate/TeacherDetail"));
const ATESessions     = lazy(() => import("./pages/ate/Sessions"));
const ATESessionDetail = lazy(() => import("./pages/ate/SessionDetail"));
const Realisation     = lazy(() => import("./pages/realisation/RealisationOverview"));
const SettingsPage    = lazy(() => import("./pages/settings/Settings"));
const ManageWebApp    = lazy(() => import("./pages/settings/ManageWebApp"));
const BudgetProfiles  = lazy(() => import("./pages/settings/BudgetProfiles"));
const SystemLogs      = lazy(() => import("./pages/settings/SystemLogs"));
const LoginPage       = lazy(() => import("./pages/auth/LoginPage"));
const DataImport      = lazy(() => import("./pages/data-import/DataImport"));
const ReportsPage       = lazy(() => import("./pages/reports/ReportsOverview"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
    },
  },
});

function LandingRoute() {
  const landingPage = useSettingsStore(s => s.landingPage);
  if (landingPage === "dashboard") return <Navigate to="/dashboard" replace />;
  return <NavigationHub />;
}

function DepartmentDetailWrapper() {
  const { id } = useParams();
  const navigate = useNavigate();
  if (!id) return <Navigate to="/departments" replace />;
  return <DepartmentDetail id={id} onClose={() => navigate("/departments")} />;
}

function EmployeeDetailWrapper() {
  const { id } = useParams();
  const navigate = useNavigate();
  if (!id) return <Navigate to="/employees" replace />;
  return <EmployeeProfile id={Number(id)} onClose={() => navigate("/employees")} />;
}

function PageFallback() {
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "var(--background)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div className="loading-spinner" />
    </div>
  );
}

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

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return typeof payload.exp === "number" && payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

function AppContent() {
  const token       = useAuthStore((s) => s.token);
  const login       = useAuthStore((s) => s.login);
  const setToken    = useAuthStore((s) => s.setToken);
  const autoRefresh = useSettingsStore((s) => s.autoRefresh);
  const blurMoney   = useSettingsStore((s) => s.blurMoney);

  useEffect(() => {
    const { sessionMode } = useSettingsStore.getState();
    const { lastLoginDate, logout } = useAuthStore.getState();
    const today = new Date().toISOString().slice(0, 10);

    if (sessionMode === "each-launch") {
      logout();
      // fall through to autoLogin — desktop-token provides a fresh token without a password
    } else if (sessionMode === "once-per-day" && lastLoginDate !== today) {
      logout();
      // fall through to autoLogin for the new day
    } else if (token && !isTokenExpired(token)) {
      return; // valid token, nothing to do
    }

    async function autoLogin() {
      try {
        const res = await fetch("http://127.0.0.1:3011/api/auth/desktop-token", { method: "POST" });
        if (!res.ok) return;
        const { token: newToken } = await res.json();
        setToken(newToken);
        
        // Login immediately to unblock app rendering
        login(newToken);

        // Fetch user info in the background
        try {
          const meRes = await fetch("http://127.0.0.1:3011/api/auth/me", {
            headers: { Authorization: `Bearer ${newToken}` },
          });
          if (meRes.ok) {
            const user = await meRes.json();
            useAuthStore.getState().setUser({
              id: user.id ?? null,
              username: user.username,
              department_id: user.department_id ?? null,
              role: user.username === "admin" ? "admin" : "manager",
              is_active: user.is_active,
              created_at: user.created_at,
            });
          }
        } catch (meErr) {
          console.error("Auto-login background profile fetch failed:", meErr);
        }
      } catch {
        // Backend not reachable yet — user will see the login page
      }
    }

    autoLogin();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.body.classList.toggle("blur-money", blurMoney);
  }, [blurMoney]);

  useEffect(() => {
    queryClient.setDefaultOptions({
      queries: {
        staleTime:       5 * 60 * 1000,
        refetchInterval: autoRefresh ? 30_000 : false,
      },
    });
    if (!autoRefresh) return;
    // Trigger an immediate refresh when autoRefresh is first enabled.
    // Ongoing per-query polling is handled by refetchInterval above — no
    // manual interval needed, and no thundering-herd from a global invalidation.
    queryClient.invalidateQueries();
  }, [autoRefresh]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={token ? <Outlet /> : <Navigate to="/login" replace />}>
              <Route path="/" element={<LandingRoute />} />

              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/budget" element={<Budget />} />
                <Route path="/departments" element={<DepartmentsOverview />} />
                <Route path="/departments/:id" element={<DepartmentDetailWrapper />} />
                <Route path="/employees" element={<Employees />} />
                <Route path="/personnel/:id" element={<EmployeeDetailWrapper />} />
                <Route path="/ate" element={<ATE />} />
                <Route path="/ate/budget" element={<ATEBudget />} />
                <Route path="/ate/teachers" element={<ATETeachers />} />
                <Route path="/ate/teachers/:id" element={<TeacherProfile />} />
                <Route path="/ate/sessions" element={<ATESessions />} />
                <Route path="/ate/sessions/:id" element={<ATESessionDetail />} />
                <Route path="/realisation" element={<Realisation />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/settings/webapp" element={<ManageWebApp />} />
                <Route path="/settings/budget-profiles" element={<BudgetProfiles />} />
                <Route path="/settings/logs" element={<SystemLogs />} />
                <Route path="/import" element={<DataImport />} />
                <Route path="/reports" element={<ReportsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <TranslationProvider config={TRANSLATION_CONFIG as any} modules={MODULES}>
        <ToastProvider position="bottom-right">
          <AppContent />
        </ToastProvider>
      </TranslationProvider>
    </ErrorBoundary>
  );
}

export default App;

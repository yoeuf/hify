import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";

interface NavItem {
  label: string;
  path: string;
  icon: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "Core",
    items: [
      { label: "Years", path: "/years", icon: "📅" },
      { label: "Departments", path: "/departments", icon: "🏢" },
      { label: "Budget Profiles", path: "/budget-profiles", icon: "💰" },
      { label: "Employees", path: "/employees", icon: "👤" },
      { label: "Configurations", path: "/configurations", icon: "⚙️" },
    ],
  },
  {
    title: "Training",
    items: [
      { label: "Trainings", path: "/trainings", icon: "📚" },
      { label: "Assignments", path: "/training-assignments", icon: "📋" },
      { label: "Histories", path: "/training-histories", icon: "📜" },
    ],
  },
  {
    title: "Recurring",
    items: [
      { label: "Programs", path: "/recurring-programs", icon: "🔄" },
      { label: "Certifications", path: "/program-certifications", icon: "🏆" },
      { label: "Sessions", path: "/sessions", icon: "🎯" },
      { label: "Attendances", path: "/session-attendances", icon: "✅" },
      { label: "Teachers", path: "/teachers", icon: "🎓" },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Logs", path: "/system-logs", icon: "📊" },
    ],
  },
];

const Layout: React.FC = () => {
  const location = useLocation();
  const [isOnline, setIsOnline] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch("http://127.0.0.1:3001/api/years");
        setIsOnline(res.ok);
      } catch {
        setIsOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">H</div>
            <span className="sidebar-logo-text">Hify</span>
            <span className="sidebar-logo-badge">Admin</span>
          </div>
          <div style={{ 
            fontSize: "10px", 
            marginTop: "8px", 
            display: "flex", 
            alignItems: "center", 
            gap: "6px",
            color: isOnline ? "var(--success)" : "var(--danger)"
          }}>
            <span style={{ 
              width: "6px", 
              height: "6px", 
              borderRadius: "50%", 
              background: isOnline ? "var(--success)" : "var(--danger)",
              boxShadow: `0 0 6px ${isOnline ? "var(--success)" : "var(--danger)"}`
            }}></span>
            {isOnline === null ? "CHECKING..." : isOnline ? "BACKEND ONLINE" : "BACKEND OFFLINE"}
          </div>
        </div>
        <div className="sidebar-nav">
          {navSections.map((section) => (
            <div key={section.title} className="nav-section">
              <div className="nav-section-label">{section.title}</div>
              {section.items.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-link${location.pathname === item.path ? " active" : ""}`}
                >
                  <span className="nav-link-icon">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </nav>
      <main className="main-content">
        <div className="main-content-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;

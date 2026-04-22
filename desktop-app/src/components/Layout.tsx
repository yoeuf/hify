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
    title: "Main Pages",
    items: [
      { label: "Dashboard", path: "/", icon: "📊" },
      { label: "Sub-Departments", path: "/departments", icon: "🏢" },
      { label: "Formations", path: "/trainings", icon: "📚" },
      { label: "Personnel", path: "/personnel", icon: "👤" },
      { label: "Reports & Export", path: "/reports", icon: "📋" },
      { label: "Settings", path: "/settings", icon: "⚙️" },
      { label: "Logs", path: "/logs", icon: "📜" },
    ],
  },
  {
    title: "ATE",
    items: [
      { label: "ATE Dashboard", path: "/ate", icon: "📈" },
      { label: "ATE Modules", path: "/ate/modules", icon: "🔄" },
      { label: "ATE Teachers", path: "/ate/teachers", icon: "🎓" },
      { label: "ATE Sessions", path: "/ate/sessions", icon: "🎯" },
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

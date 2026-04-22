import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";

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
      { label: "Web Users", path: "/web-users", icon: "🌐" },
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
  const [isWebOnline, setIsWebOnline] = React.useState<boolean>(false);
  const [isStarting, setIsStarting] = React.useState<boolean>(false);
  const [webError, setWebError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch("http://127.0.0.1:3001/api/years");
        setIsOnline(res.ok);
      } catch {
        setIsOnline(false);
      }

      try {
        const res = await fetch("http://localhost:5173", { mode: 'no-cors' });
        setIsWebOnline(true);
        setWebError(null); // Clear error if we detect it's back online
      } catch {
        setIsWebOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleToggle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const active = e.target.checked;
    setIsStarting(true);
    setWebError(null);
    try {
      await invoke("toggle_web_app", { active });
    } catch (err) {
      console.error("Failed to toggle web app:", err);
      setWebError(String(err));
    } finally {
      setTimeout(() => setIsStarting(false), 2000);
    }
  };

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
        
        <div className="sidebar-footer">
          <div className="cta-card" style={{ borderColor: webError ? 'var(--danger)' : undefined }}>
            <div className="toggle-row">
              <span className="toggle-label">Browser App</span>
              <label className="switch">
                <input 
                  type="checkbox" 
                  checked={isWebOnline} 
                  onChange={handleToggle}
                  disabled={isStarting}
                />
                <span className="slider"></span>
              </label>
            </div>
            
            {isWebOnline ? (
              <>
                <div className="cta-url">http://localhost:5173</div>
                <button 
                  className="btn-primary" 
                  style={{ width: '100%', fontSize: '11px', padding: '8px', marginTop: '8px' }}
                  onClick={() => window.open('http://localhost:5173', '_blank')}
                >
                  🚀 Launch
                </button>
              </>
            ) : (
              <div style={{ fontSize: '10px', color: webError ? 'var(--danger)' : 'var(--text-muted)', textAlign: 'center' }}>
                {isStarting ? 'Starting...' : webError ? `⚠️ ${webError}` : 'Offline — Toggle to run'}
              </div>
            )}

            {webError && !isWebOnline && !isStarting && (
              <button 
                onClick={() => setWebError(null)}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--text-muted)', 
                  fontSize: '9px', 
                  textDecoration: 'underline', 
                  cursor: 'pointer',
                  marginTop: '4px' 
                }}
              >
                Clear Error
              </button>
            )}
          </div>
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

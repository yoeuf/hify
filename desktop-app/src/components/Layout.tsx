import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import FloatingNav from "./FloatingNav";
import { api } from "../lib/api";

const Layout: React.FC = () => {
  const [isNavLocked, setIsNavLocked] = useState(true);
  const [activeYearId, setActiveYearId] = useState<string | undefined>();
  const [isOnline, setIsOnline] = useState<boolean | null>(null);

  // Fetch years for the FloatingNav
  const { data: years } = useQuery({
    queryKey: ["years"],
    queryFn: api.years.list,
  });

  const yearList = years?.map(y => ({
    id: String(y.id),
    label: String(y.value),
    active: y.id === Number(activeYearId)
  })) || [];

  useEffect(() => {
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
    <div className="app-layout" style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
      <FloatingNav 
        annees={yearList}
        activeAnnee={activeYearId}
        onYearChange={(id) => setActiveYearId(id)}
        onLockChange={(locked) => setIsNavLocked(locked)}
      />
      
      <main className="main-content" style={{ 
        paddingTop: isNavLocked ? "140px" : "40px",
        paddingLeft: "24px",
        paddingRight: "24px",
        transition: "padding-top 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)",
        minHeight: '100vh'
      }}>
        <div className="main-content-inner" style={{ background: 'var(--surface)', borderRadius: '8px', padding: '24px', boxShadow: 'var(--shadow-sm)', minHeight: '200px' }}>
          <Outlet />
        </div>

        {/* Floating Backend Status */}
        <div style={{ 
          position: "fixed",
          bottom: "20px",
          right: "20px",
          padding: "8px 12px",
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: "999px",
          fontSize: "10px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          boxShadow: "var(--shadow-md)",
          zIndex: 50,
          color: isOnline ? "var(--success)" : "var(--danger)"
        }}>
          <span style={{ 
            width: "6px", 
            height: "6px", 
            borderRadius: "50%", 
            background: isOnline ? "var(--success)" : "var(--danger)",
            boxShadow: `0 0 6px ${isOnline ? "var(--success)" : "var(--danger)"}`
          }}></span>
          {isOnline === null ? "CHECKING..." : isOnline ? "ONLINE" : "OFFLINE"}
        </div>
      </main>
    </div>
  );
};

export default Layout;

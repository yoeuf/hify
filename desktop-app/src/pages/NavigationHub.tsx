import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LogOut, LayoutDashboard, Plane } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../lib/api";
import { useAuthStore } from "../store/auth";
import { T, sans } from "../lib/tokens";
import { PlaneButton } from "../components/CollectionButtons";

type Section = "departments" | "ate" | "realisations" | "formation";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "departments", label: "Departments" },
  { id: "ate", label: "ATE" },
  { id: "realisations", label: "Réalisations" },
  { id: "formation", label: "Formation" },
];

export default function NavigationHub() {
  const [activeTab, setActiveTab] = useState<Section>("departments");
  const [direction, setDirection] = useState(0); // 1 for down, -1 for up
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  const currentIndex = SECTIONS.findIndex((s) => s.id === activeTab);
  const prevIndex = useRef(currentIndex);

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: api.departments.list,
  });

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Keyboard and Scroll Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        const nextIndex = (currentIndex + 1) % SECTIONS.length;
        setActiveTab(SECTIONS[nextIndex].id);
      }
    };

    let lastScrollTime = 0;
    const handleWheel = (e: WheelEvent) => {
      const now = Date.now();
      if (now - lastScrollTime < 500) return; // Throttle scroll
      
      if (Math.abs(e.deltaY) > 20) {
        if (e.deltaY > 0) {
          // Scroll Down
          const nextIndex = Math.min(currentIndex + 1, SECTIONS.length - 1);
          if (nextIndex !== currentIndex) {
            setActiveTab(SECTIONS[nextIndex].id);
            lastScrollTime = now;
          }
        } else {
          // Scroll Up
          const nextIndex = Math.max(currentIndex - 1, 0);
          if (nextIndex !== currentIndex) {
            setActiveTab(SECTIONS[nextIndex].id);
            lastScrollTime = now;
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("wheel", handleWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("wheel", handleWheel);
    };
  }, [currentIndex]);

  useEffect(() => {
    if (currentIndex > prevIndex.current) setDirection(1);
    else if (currentIndex < prevIndex.current) setDirection(-1);
    else setDirection(0);
    prevIndex.current = currentIndex;
  }, [currentIndex]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    },
    exit: {
      opacity: 0,
      transition: {
        staggerChildren: 0.02,
        staggerDirection: -1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2 } }
  };

  const renderCTAs = () => {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-w-5xl px-12"
        >
          {activeTab === "departments" && (
            <>
              {(departments || []).slice(0, 11).map((dept) => (
                <motion.div key={dept.id} variants={itemVariants}>
                  <PlaneButton
                    label={dept.name}
                    onClick={() => navigate(`/departments/${dept.id}`)}
                    size="sm"
                    variant="solid"
                    style={{ width: '100%', minWidth: 160 }}
                  />
                </motion.div>
              ))}
              <motion.div variants={itemVariants}>
                <PlaneButton
                  label="All Units"
                  onClick={() => navigate("/departments")}
                  size="sm"
                  variant="solid"
                  accent="#d31e28"
                  style={{ width: '100%' }}
                />
              </motion.div>
            </>
          )}
          {activeTab === "ate" && (
            <>
              {["Overview", "Budget", "Teachers", "Employees"].map((label) => (
                <motion.div key={label} variants={itemVariants}>
                  <PlaneButton 
                    label={label} 
                    onClick={() => navigate(`/ate${label === 'Overview' ? '' : '/' + label.toLowerCase()}`)} 
                    size="md" 
                    variant="solid"
                    style={{ width: '100%' }}
                  />
                </motion.div>
              ))}
            </>
          )}
          {activeTab === "formation" && (
            <>
              {[
                { label: "New Program", path: "/import", accent: "#10b981" },
                { label: "Catalog", path: "/trainings" },
                { label: "Sessions", path: "/trainings" },
                { label: "Planning", path: "/trainings" }
              ].map((item) => (
                <motion.div key={item.label} variants={itemVariants}>
                  <PlaneButton 
                    label={item.label} 
                    onClick={() => navigate(item.path)} 
                    size="md" 
                    variant="solid" 
                    accent={item.accent}
                    style={{ width: '100%' }}
                  />
                </motion.div>
              ))}
            </>
          )}
          {activeTab === "realisations" && (
            <>
              {[
                { label: "Monthly", path: "/realisation/month" },
                { label: "Annual", path: "/realisation/year" },
                { label: "Tracking", path: "/realisation" },
                { label: "Reports", path: "/reports" }
              ].map((item) => (
                <motion.div key={item.label} variants={itemVariants}>
                  <PlaneButton 
                    label={item.label} 
                    onClick={() => navigate(item.path)} 
                    size="md" 
                    variant="solid" 
                    style={{ width: '100%' }}
                  />
                </motion.div>
              ))}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    );
  };

  return (
    <div className="fixed inset-0 bg-[#1c1a18] overflow-hidden flex flex-col font-sans select-none">
      {/* Background Image with Red Overlay */}
      <div className="absolute inset-0 z-0">
        <img
          src="/air_algerie_plane.png"
          alt="Air Algérie Plane"
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-[#d31e28]/20 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1c1a18] via-transparent to-[#1c1a18]/40" />
        
        {/* Subtle animated light sweep */}
        <motion.div 
          animate={{ x: ['-100%', '200%'] }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 pointer-events-none"
        />
      </div>

      {/* Header Bar */}
      <header className="relative z-20 flex items-center justify-between px-10 py-8">
        <div className="flex items-center gap-6">
          <button
            onClick={handleLogout}
            className="group flex flex-col items-start transition-all"
          >
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-full bg-white/5 group-hover:bg-[#d31e28]/20 transition-colors">
                <LogOut size={16} className="text-[#d31e28]" />
              </div>
              <span className="text-sm font-bold text-white tracking-tight">Sign Out</span>
            </div>
          </button>
          
          <div className="h-8 w-px bg-white/10" />

          <Link
            to="/dashboard"
            className="group flex flex-col items-start transition-all"
          >
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors">
                <LayoutDashboard size={16} className="text-white/60" />
              </div>
              <span className="text-sm font-bold text-white tracking-tight">Dashboard</span>
            </div>
          </Link>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-4">
          <div className="flex flex-col items-end leading-none">
            <span className="text-2xl font-black tracking-[0.2em] text-white">HIFY</span>
            <span className="text-[8px] font-bold tracking-[0.4em] text-[#d31e28]">AIR ALGÉRIE</span>
          </div>
          <div className="w-px h-8 bg-white/20" />
          <img src="/air-algerie-logo.svg" alt="Air Algérie" className="h-10 w-auto brightness-0 invert opacity-90" />
        </div>

        <div className="w-48" />
      </header>

      {/* Right-Side Navigation Rail */}
      <div className="absolute right-12 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-12">
        {SECTIONS.map((section) => {
          const isActive = activeTab === section.id;
          return (
            <button
              key={section.id}
              onClick={() => setActiveTab(section.id)}
              className="group flex items-center gap-6 outline-none"
            >
              <div className="flex flex-col items-end">
                <span className={`text-sm font-bold tracking-wider transition-all duration-300 ${isActive ? 'text-white' : 'text-white/30 group-hover:text-white/60'}`}>
                  {section.label}
                </span>
                <motion.div 
                  initial={false}
                  animate={{ width: isActive ? "100%" : "0%", opacity: isActive ? 1 : 0 }}
                  className="h-0.5 bg-[#d31e28]" 
                />
              </div>
              
              <div className="w-6 h-6 flex items-center justify-center relative">
                {!isActive && (
                  <div className="w-2 h-2 rounded-full bg-white/20 group-hover:bg-white/40 transition-all duration-300" />
                )}
                {isActive && (
                  <motion.div
                    layoutId="activePlane"
                    initial={false}
                    animate={{ 
                      rotate: direction === 1 ? 135 : direction === -1 ? -45 : 45,
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  >
                    <Plane 
                      size={22} 
                      className="text-[#d31e28] drop-shadow-[0_0_15px_rgba(211,30,40,0.8)]" 
                    />
                  </motion.div>
                )}
              </div>
            </button>
          );
        })}
        <div className="h-24 w-px bg-gradient-to-b from-white/10 to-transparent mt-4 self-center" />
      </div>

      {/* Content Area */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center">
        <div className="relative w-full flex items-center justify-center">
            {/* Subtle glow behind CTAs */}
            <div className="absolute inset-0 bg-[#d31e28]/5 blur-[120px] rounded-full pointer-events-none" />
            
            <div className="relative z-10">
                {renderCTAs()}
            </div>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="relative z-20 px-10 py-8 flex justify-between items-end">
        <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-white/40">© 2026 HIFY × Air Algérie.</span>
        </div>
        <div className="text-white/5 font-black text-7xl tracking-tighter absolute bottom-4 right-10 pointer-events-none">
            AFRICA
        </div>
      </footer>
    </div>
  );
}

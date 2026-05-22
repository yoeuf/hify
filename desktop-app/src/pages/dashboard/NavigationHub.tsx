import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  LogOut, LayoutDashboard, Plane,
  LayoutGrid, BarChart2, GraduationCap, Users,
  Plus, BookOpen, Calendar, TrendingUp, Target, FileText, CalendarDays,
} from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useTransform, type Variants } from "framer-motion";
import { api } from "../../lib/api";
import { useAuthStore } from "../../store/auth";
import { PlaneButton } from "../../components/ui/CollectionButtons";
import { Heading, Text } from "../../components/ui/Typography";
import { useTranslation } from "l_i18n";

type Section = "departments" | "ate" | "realisations" | "formation";


// Noise texture overlay via SVG filter
const NoiseTexture = () => (
  <svg className="absolute inset-0 w-full h-full opacity-[0.035] pointer-events-none z-10" aria-hidden>
    <filter id="noise">
      <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#noise)" />
  </svg>
);

// Tile for department names — full text visible, wraps on long names
const DeptTile: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: "100%", minHeight: 56,
        padding: "12px 16px 12px 14px",
        borderRadius: 10,
        background: hov
          ? "rgba(161,16,25,0.18)"
          : "rgba(255,255,255,0.09)",
        border: `1px solid ${hov ? "rgba(161,16,25,0.55)" : "rgba(255,255,255,0.16)"}`,
        color: hov ? "#fff" : "rgba(255,255,255,0.88)",
        fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase",
        cursor: "pointer", outline: "none",
        transition: "all 0.2s ease",
        display: "flex", alignItems: "flex-start", gap: 10,
        fontFamily: "Manrope, sans-serif",
        boxShadow: hov
          ? "0 4px 20px -6px rgba(161,16,25,0.35), inset 0 1px 0 rgba(255,255,255,0.08)"
          : "inset 0 1px 0 rgba(255,255,255,0.06)",
        textAlign: "left",
      }}
    >
      <span style={{
        width: 5, height: 5, borderRadius: "50%", flexShrink: 0,
        marginTop: 3,
        background: hov ? "var(--accent-crimson)" : "rgba(255,255,255,0.4)",
        boxShadow: hov ? "0 0 8px rgba(161,16,25,1)" : "none",
        transition: "all 0.2s",
      }} />
      <span style={{ flex: 1, minWidth: 0, lineHeight: 1.5 }}>
        {label}
      </span>
    </button>
  );
};

// Rich icon card for ATE / Formation / Réalisations sections
const SectionCard: React.FC<{
  label: string;
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  onClick: () => void;
  accent?: string;
}> = ({ label, icon: Icon, onClick, accent }) => {
  const [hov, setHov] = React.useState(false);
  const col = accent || "#fff";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: "100%", minHeight: 92,
        padding: "18px 20px 16px",
        borderRadius: 12,
        background: hov ? "rgba(255,255,255,0.11)" : "rgba(255,255,255,0.07)",
        border: `1px solid ${hov ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.13)"}`,
        cursor: "pointer", outline: "none",
        transition: "all 0.22s ease",
        display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12,
        fontFamily: "Manrope, sans-serif",
        boxShadow: hov
          ? "0 10px 30px -8px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1)"
          : "inset 0 1px 0 rgba(255,255,255,0.06)",
      }}
    >
      <Icon size={18} style={{ color: hov ? col : "rgba(255,255,255,0.5)", transition: "color 0.2s" }} />
      <span style={{
        color: hov ? "#fff" : "rgba(255,255,255,0.82)",
        fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase",
        transition: "color 0.2s",
      }}>
        {label}
      </span>
    </button>
  );
};

export default function NavigationHub() {
  const [activeTab, setActiveTab] = useState<Section>("departments");
  const [planeRotation, setPlaneRotation] = useState(45);
  const [hoveredSection, setHoveredSection] = useState<Section | null>(null);
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const { t } = useTranslation();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const SECTIONS = useMemo(() => [
    { id: "departments" as const, label: t("home.units"), sublabel: t("home.organizationalUnits") },
    { id: "ate" as const, label: t("home.ate"), sublabel: t("home.analysisTools") },
    { id: "realisations" as const, label: t("home.realisations"), sublabel: t("home.performanceTracking") },
    { id: "formation" as const, label: t("home.formation"), sublabel: t("home.trainingPrograms") },
  ], [t]);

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

  // Parallax mouse tracking
  const handleMouseMove = (e: React.MouseEvent) => {
    const { innerWidth, innerHeight } = window;
    mouseX.set((e.clientX / innerWidth - 0.5) * 30);
    mouseY.set((e.clientY / innerHeight - 0.5) * 20);
  };

  const bgX = useTransform(mouseX, (v) => `${-v * 0.4}px`);
  const bgY = useTransform(mouseY, (v) => `${-v * 0.4}px`);

  // Keyboard + Scroll Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        const nextIndex = (currentIndex + 1) % SECTIONS.length;
        setActiveTab(SECTIONS[nextIndex].id);
      }
      if (e.code === "ArrowDown") {
        const nextIndex = Math.min(currentIndex + 1, SECTIONS.length - 1);
        if (nextIndex !== currentIndex) setActiveTab(SECTIONS[nextIndex].id);
      }
      if (e.code === "ArrowUp") {
        const nextIndex = Math.max(currentIndex - 1, 0);
        if (nextIndex !== currentIndex) setActiveTab(SECTIONS[nextIndex].id);
      }
    };

    let lastScrollTime = 0;
    const handleWheel = (e: WheelEvent) => {
      const now = Date.now();
      if (now - lastScrollTime < 600) return;
      if (Math.abs(e.deltaY) > 20) {
        if (e.deltaY > 0) {
          const nextIndex = Math.min(currentIndex + 1, SECTIONS.length - 1);
          if (nextIndex !== currentIndex) { setActiveTab(SECTIONS[nextIndex].id); lastScrollTime = now; }
        } else {
          const nextIndex = Math.max(currentIndex - 1, 0);
          if (nextIndex !== currentIndex) { setActiveTab(SECTIONS[nextIndex].id); lastScrollTime = now; }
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
    if (currentIndex > prevIndex.current) setPlaneRotation(135);      // point down-right: about to travel down
    else if (currentIndex < prevIndex.current) setPlaneRotation(-45); // point up-right: about to travel up
    prevIndex.current = currentIndex;
  }, [currentIndex]);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.06, delayChildren: 0.05 },
    },
    exit: {
      opacity: 0,
      transition: { staggerChildren: 0.03, staggerDirection: -1 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 24, scale: 0.93, filter: "blur(4px)" },
    visible: {
      opacity: 1, y: 0, scale: 1, filter: "blur(0px)",
      transition: { type: "spring", stiffness: 340, damping: 28 },
    },
    exit: {
      opacity: 0, scale: 0.88, filter: "blur(6px)",
      transition: { duration: 0.18 },
    },
  };

  const sectionData: Record<
    "ate" | "formation" | "realisations",
    { label: string; path: string; icon: React.ComponentType<any>; accent?: string }[]
  > = {
    ate: [
      { label: t("home.ate"),  path: "/ate",            icon: LayoutGrid    },
      { label: t("home.budget", "Modules"),   path: "/ate/budget",     icon: BarChart2     },
      { label: t("home.teachers", "Teachers"),  path: "/ate/teachers",   icon: GraduationCap },
      { label: t("home.employees", "Employees"), path: "/ate/employees",  icon: Users         },
    ],
    formation: [
      { label: t("home.newProgram", "New Program"), path: "/import",    icon: Plus,         accent: "#10b981" },
    ],
    realisations: [
      { label: t("home.monthly", "Monthly"),   path: "/realisation/month", icon: Calendar    },
      { label: t("home.annual", "Annual"),    path: "/realisation/year",  icon: TrendingUp  },
      { label: t("home.tracking", "Tracking"),  path: "/realisation",       icon: Target      },
      { label: t("home.reports", "Reports"),   path: "/reports",           icon: FileText    },
    ],
  };

  const renderCTAs = () => (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeTab}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={
          activeTab === "departments"
            ? "grid grid-cols-2 md:grid-cols-3 gap-3 max-w-3xl px-10"
            : "grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-3xl px-10"
        }
      >
        {activeTab === "departments" && (
          <>
            {(departments || []).slice(0, 11).map((dept) => (
              <motion.div key={dept.id} variants={itemVariants}>
                <DeptTile
                  label={dept.name}
                  onClick={() => navigate(`/departments/${dept.id}`)}
                />
              </motion.div>
            ))}
            <motion.div variants={itemVariants}>
              <PlaneButton
                label={t("home.allUnits")}
                onClick={() => navigate("/departments")}
                size="sm"
                variant="solid"
                accent="var(--accent-crimson)"
                style={{ width: "100%" }}
              />
            </motion.div>
          </>
        )}
        {(activeTab === "ate" || activeTab === "formation" || activeTab === "realisations") &&
          sectionData[activeTab].map((item) => (
            <motion.div key={item.label} variants={itemVariants}>
              <SectionCard
                label={item.label}
                icon={item.icon}
                onClick={() => navigate(item.path)}
                accent={item.accent}
              />
            </motion.div>
          ))}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div
      className="fixed inset-0 overflow-hidden flex flex-col select-none"
      style={{ background: "#100e0c", fontFamily: "Manrope, sans-serif" }}
      onMouseMove={handleMouseMove}
    >
      <NoiseTexture />

      {/* === BACKGROUND LAYER === */}
      <div className="absolute inset-0 z-0">
        {/* Parallax plane image */}
        <motion.div
          className="absolute inset-[-5%]"
          style={{ x: bgX, y: bgY }}
        >
          <img
            src="/air_algerie_plane.png"
            alt=""
            aria-hidden
            className="w-full h-full object-cover opacity-55"
            style={{ filter: "saturate(0.7) contrast(1.1)" }}
          />
        </motion.div>

        {/* Layered gradient vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 40% 50%, transparent 0%, #0c0a09 75%), linear-gradient(to top, #0c0a09 0%, transparent 40%, #0c0a09 100%)",
          }}
        />
        {/* Red atmospheric bleed */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 50% 50% at 30% 60%, rgba(161,16,25,0.12) 0%, transparent 70%)",
          }}
        />

        {/* Light sweep */}
        <div
          className="hub-light-sweep absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.04) 50%, transparent 60%)",
          }}
        />
      </div>

      {/* === HEADER === */}
      <header className="relative z-20 flex items-center justify-between px-10 pt-8 pb-4">
        {/* Left actions */}
        <div className="flex items-center gap-5">
          <button
            onClick={handleLogout}
            className="group flex items-center gap-2.5 px-3 py-1.5 rounded-full transition-all duration-300"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(228,36,28,0.15)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
          >
            <LogOut size={13} style={{ color: "var(--accent-crimson)" }} />
            <span className="text-xs font-semibold text-white/70 group-hover:text-white tracking-wider uppercase transition-colors">
              {t("home.signOut")}
            </span>
          </button>

          <div className="w-px h-5 bg-white/10" />

          <Link
            to="/dashboard"
            className="group flex items-center gap-2.5 px-3 py-1.5 rounded-full transition-all duration-300"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.08)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
          >
            <LayoutDashboard size={13} className="text-white/40 group-hover:text-white/70 transition-colors" />
            <span className="text-xs font-semibold text-white/50 group-hover:text-white/80 tracking-wider uppercase transition-colors">
              {t("home.dashboard")}
            </span>
          </Link>
        </div>

        {/* Centre wordmark */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-5">
          <div className="flex flex-col items-end leading-none gap-1">
            <span
              className="text-3xl font-black tracking-[0.25em] text-white"
              style={{ letterSpacing: "0.3em", fontFamily: "Manrope, sans-serif" }}
            >
              HIFY
            </span>
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-[var(--accent-crimson)]/60" />
              <span className="text-[8px] font-bold tracking-[0.5em] text-[var(--accent-crimson)]">
                AIR ALGÉRIE
              </span>
              <div className="h-px flex-1 bg-[var(--accent-crimson)]/60" />
            </div>
          </div>
          <div className="w-px h-10" style={{ background: "linear-gradient(to bottom, transparent, rgba(255,255,255,0.2), transparent)" }} />
          <img
            src="/air-algerie-logo.svg"
            alt="Air Algérie"
            className="h-10 w-auto brightness-0 invert opacity-80"
          />
        </div>

        <div className="w-48" />
      </header>

      {/* === RIGHT NAVIGATION RAIL === */}
      <div className="absolute right-10 top-1/2 -translate-y-1/2 z-20 flex items-stretch gap-5">
        {/* Buttons column */}
        <div className="flex flex-col items-end gap-8">
        {/* Section index counter */}
        <div className="flex items-center gap-2 mb-2 opacity-55">
          <span className="text-[10px] font-mono text-white tracking-widest">
            {String(currentIndex + 1).padStart(2, "0")} / {String(SECTIONS.length).padStart(2, "0")}
          </span>
        </div>

        {SECTIONS.map((section) => {
          const isActive = activeTab === section.id;
          const isHovered = hoveredSection === section.id;
          return (
            <button
              key={section.id}
              onClick={() => setActiveTab(section.id)}
              onMouseEnter={() => setHoveredSection(section.id)}
              onMouseLeave={() => setHoveredSection(null)}
              className="group flex items-center gap-5 outline-none"
            >
              <div className="flex flex-col items-end gap-0.5">
                <AnimatePresence>
                  {(isActive || isHovered) && (
                    <motion.span
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 0.4, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.2 }}
                      className="text-[9px] font-medium tracking-widest text-white uppercase"
                    >
                      {section.sublabel}
                    </motion.span>
                  )}
                </AnimatePresence>
                <span
                  className="text-sm font-bold tracking-wider transition-all duration-300"
                  style={{
                    color: isActive ? "#fff" : isHovered ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.25)",
                  }}
                >
                  {t(`home.${section.id === 'departments' ? 'units' : section.id}`)}
                </span>
                <motion.div
                  initial={false}
                  animate={{ width: isActive ? "100%" : isHovered ? "40%" : "0%", opacity: isActive ? 1 : 0.5 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  style={{ height: 1.5, background: "var(--accent-crimson)", borderRadius: 2 }}
                />
              </div>

              {/* Plane / dot indicator */}
              <div className="w-6 h-6 flex items-center justify-center">
                {!isActive ? (
                  <motion.div
                    animate={{ scale: isHovered ? 1.6 : 1, opacity: isHovered ? 0.6 : 0.2 }}
                    className="w-1.5 h-1.5 rounded-full bg-white"
                  />
                ) : (
                  <motion.div
                    layoutId="activePlane"
                    initial={false}
                    animate={{ rotate: planeRotation }}
                    onLayoutAnimationComplete={() => setPlaneRotation(45)}
                    transition={{
                      layout: { type: "spring", stiffness: 260, damping: 28, delay: 0.09 },
                      rotate: { type: "spring", stiffness: 420, damping: 20 },
                    }}
                  >
                    <Plane
                      size={20}
                      style={{
                        color: "var(--accent-crimson)",
                        filter: "drop-shadow(0 0 12px rgba(161,16,25,0.9)) drop-shadow(0 0 4px rgba(161,16,25,0.6))",
                      }}
                    />
                  </motion.div>
                )}
              </div>
            </button>
          );
        })}
        </div>{/* end buttons column */}

        {/* Decorative tail line — right side */}
        <div
          style={{
            width: 1,
            background: "linear-gradient(to bottom, transparent, rgba(255,255,255,0.14) 25%, rgba(255,255,255,0.14) 75%, transparent)",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* === MAIN CONTENT === */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center">
        {/* Section title above buttons */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`title-${activeTab}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3 }}
            className="mb-8 flex flex-col items-center gap-1"
          >
            <span
              className="text-[10px] font-bold tracking-[0.5em] uppercase"
              style={{ color: "var(--accent-crimson)", opacity: 0.8 }}
            >
              {t(`home.${activeTab === 'departments' ? 'organizationalUnits' : activeTab === 'ate' ? 'analysisTools' : activeTab === 'formation' ? 'trainingPrograms' : 'performanceTracking'}`)}
            </span>
            <span className="text-4xl font-black text-white tracking-tight">
              {t(`home.${activeTab === 'departments' ? 'units' : activeTab}`)}
            </span>
          </motion.div>
        </AnimatePresence>

        <div className="relative w-full flex items-center justify-center">
          {/* Glow halo */}
          <div
            className="hub-glow-pulse absolute w-[600px] h-[300px] rounded-full pointer-events-none"
            style={{ background: "radial-gradient(ellipse, rgba(161,16,25,0.3) 0%, transparent 70%)" }}
          />
          <div className="relative z-10">{renderCTAs()}</div>
        </div>

        {/* Scroll hint */}
        <div className="hub-hint-pulse mt-12 flex flex-col items-center gap-2 pointer-events-none">
          <div className="flex gap-1">
            {SECTIONS.map((s, i) => (
              <div
                key={s.id}
                className="rounded-full transition-all duration-400"
                style={{
                  width: activeTab === s.id ? 20 : 4,
                  height: 4,
                  background: activeTab === s.id ? "var(--accent-crimson)" : "rgba(255,255,255,0.2)",
                }}
              />
            ))}
          </div>
          <span className="text-[9px] tracking-[0.4em] text-white/20 uppercase font-medium">
            {t("home.scrollHint")}
          </span>
        </div>
      </main>

      {/* === FOOTER === */}
      <footer className="relative z-20 px-10 py-7 flex justify-between items-end">
        <span className="text-[10px] font-medium tracking-widest text-white/20 uppercase">
          © 2026 HIFY × Air Algérie
        </span>

        {/* Giant ghost wordmark */}
        <div
          className="absolute bottom-2 right-8 font-black text-8xl tracking-tighter pointer-events-none"
          style={{
            color: "transparent",
            WebkitTextStroke: "1px rgba(255,255,255,0.04)",
            userSelect: "none",
          }}
        >
          ALGERIA
        </div>

        {/* Build stamp */}
        <span className="text-[9px] tracking-widest text-white/15 font-mono uppercase">
          v2.0 · {new Date().getFullYear()}
        </span>
      </footer>
    </div>
  );
}
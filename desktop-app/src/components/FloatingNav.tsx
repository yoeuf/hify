import { useState, useEffect, useRef, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  GraduationCap,
  Users,
  FileText,
  Activity,
  BookOpen,
  UserCheck,
  Calendar,
  Settings,
  ChevronDown,
  Clock,
  Globe,
  FileSpreadsheet,
  type LucideIcon,
} from "lucide-react";

const airAlgerieLogo1 = "/favicon.svg";

/* ── Types ──────────────────────────────────────────────────────────── */
type Tab = {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
};

type Annee = {
  id: string;
  label: string;
  active?: boolean;
};

type FloatingNavProps = {
  annees?: Annee[];
  activeAnnee?: string;
  onYearChange?: (anneeId: string) => void;
  onVisibilityChange?: (visible: boolean) => void;
  onLockChange?: (locked: boolean) => void;
};

/* ── Data Mapping ───────────────────────────────────────────────────── */
const HOME: Tab = { id: "dashboard", label: "Accueil", icon: LayoutDashboard, path: "/" };

const GROUP_A: Tab[] = [
  { id: "departments", label: "Sous-Directions", icon: Building2,     path: "/departments" },
  { id: "trainings",   label: "Formations",      icon: GraduationCap, path: "/trainings" },
  { id: "personnel",   label: "Personnel",        icon: Users,         path: "/personnel"  },
  { id: "reports",     label: "Rapports",         icon: FileText,      path: "/reports"    },
  { id: "import",      label: "Import",          icon: FileSpreadsheet, path: "/import"    },
];

const GROUP_B: Tab[] = [
  { id: "ate",          label: "ATE Dashboard", icon: Activity,  path: "/ate"          },
  { id: "ate-modules",  label: "Modules",        icon: BookOpen,  path: "/ate/modules"  },
  { id: "ate-teachers", label: "Formateurs",     icon: UserCheck, path: "/ate/teachers" },
  { id: "ate-sessions", label: "Sessions",       icon: Calendar,  path: "/ate/sessions" },
];

const SETTINGS: Tab = { id: "settings", label: "Paramètres", icon: Settings, path: "/settings" };

const ALL: Tab[] = [HOME, ...GROUP_A, ...GROUP_B, SETTINGS];

/* ── Design Tokens ──────────────────────────────────────────────────── */
const ACCENT = "#E4241C";
const ACCENT_DARK = "#A51A14";

const SPRINGY =
  "transform 420ms cubic-bezier(.34,1.56,.64,1), width 420ms cubic-bezier(.34,1.56,.64,1), background 280ms ease, box-shadow 280ms ease";

/* ── Separator ──────────────────────────────────────────────────────── */
function Sep() {
  return (
    <div
      style={{
        width: 1,
        height: 22,
        background: "var(--nav-sep)",
        flexShrink: 0,
      }}
    />
  );
}

/* ── Nav Button ─────────────────────────────────────────────────────── */
type NavBtnProps = {
  tab: Tab;
  active: string;
  onSelect: (tab: Tab) => void;
};

function NavBtn({ tab, active, onSelect }: NavBtnProps) {
  const [hovered, setHovered] = useState(false);
  const isA = active === tab.id;
  const TabIcon = tab.icon;

  const btnStyle: CSSProperties = {
    appearance: "none",
    border: "none",
    cursor: "pointer",
    height: 40,
    width: isA ? "auto" : 40,
    padding: isA ? "0 14px 0 10px" : 0,
    minWidth: 40,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    background: isA
      ? `linear-gradient(135deg, ${ACCENT}, ${ACCENT_DARK})`
      : hovered
      ? "var(--nav-hover-bg)"
      : "transparent",
    color: isA ? "#fff" : "var(--nav-text-muted)",
    boxShadow: isA
      ? `0 6px 18px ${ACCENT}55, inset 0 1px 0 rgba(255,255,255,0.25)`
      : "none",
    transition: SPRINGY,
    position: "relative",
    fontFamily: "inherit",
  };

  const labelStyle: CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "-0.005em",
    whiteSpace: "nowrap",
    maxWidth: isA ? 200 : 0,
    opacity: isA ? 1 : 0,
    overflow: "hidden",
    transition:
      "max-width 420ms cubic-bezier(.34,1.56,.64,1), opacity 240ms ease",
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(tab)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={tab.label}
      style={btnStyle}
    >
      <TabIcon size={17} />
      <span style={labelStyle}>{tab.label}</span>
    </button>
  );
}

/* ── Web app status hook ────────────────────────────────────────────── */
const WEB_APP_URL = "http://localhost:5173";
const ADMIN_API = "http://localhost:3001";

type WebAppStatus = { online: boolean; starting: boolean; start: () => void };

function useWebAppStatus(): WebAppStatus {
  const [online, setOnline] = useState(false);
  const [starting, setStarting] = useState(false);
  const scheduleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    let backoff = 4_000;

    const schedule = (delay: number) => {
      scheduleRef.current = setTimeout(check, delay);
    };

    async function check() {
      try {
        const res = await fetch(`${ADMIN_API}/api/webapp/status`);
        const data = await res.json();
        if (cancelledRef.current) return;
        if (data.online) {
          setOnline(true);
          setStarting(false);
          backoff = 4_000;
          schedule(5_000);
        } else {
          setOnline(false);
          backoff = Math.min(backoff * 2, 30_000);
          schedule(backoff);
        }
      } catch {
        if (cancelledRef.current) return;
        setOnline(false);
        backoff = Math.min(backoff * 2, 30_000);
        schedule(backoff);
      }
    }

    check();
    return () => {
      cancelledRef.current = true;
      if (scheduleRef.current) clearTimeout(scheduleRef.current);
    };
  }, []);

  const start = () => {
    setStarting(true);
    fetch(`${ADMIN_API}/api/webapp/start`, { method: "POST" }).catch(() => setStarting(false));
    // Kick off faster polling to detect when it's ready
    if (scheduleRef.current) clearTimeout(scheduleRef.current);
    let attempts = 0;
    const poll = async () => {
      if (cancelledRef.current || attempts++ > 40) { setStarting(false); return; }
      try {
        const res = await fetch(`${ADMIN_API}/api/webapp/status`);
        const data = await res.json();
        if (data.online) { setOnline(true); setStarting(false); return; }
      } catch { /* backend not up yet */ }
      scheduleRef.current = setTimeout(poll, 1_500);
    };
    scheduleRef.current = setTimeout(poll, 2_000);
  };

  return { online, starting, start };
}

/* ── Live clock hook ────────────────────────────────────────────────── */
type LiveTime = { day: string; time: string };

function useLiveTime(): LiveTime {
  const [value, setValue] = useState(() => formatTime(new Date()));
  useEffect(() => {
    const tick = () => setValue(formatTime(new Date()));
    tick();
    const now = new Date();
    const msToNextMinute =
      (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      tick();
      intervalId = setInterval(tick, 60_000);
    }, msToNextMinute);
    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);
  return value;
}

function formatTime(d: Date): LiveTime {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return { day: day.replace(".", ""), time };
}

/* ── FloatingNav ────────────────────────────────────────────────────── */
const TRIGGER_PX = 64;

export default function FloatingNav({
  annees,
  activeAnnee,
  onYearChange,
  onVisibilityChange,
  onLockChange,
}: FloatingNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [active, setActive] = useState<string>("dashboard");
  const [visible, setVisible] = useState<boolean>(true);
  const [isLocked, setIsLocked] = useState<boolean>(true);
  const [yearOpen, setYearOpen] = useState<boolean>(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const yearRef = useRef<HTMLDivElement>(null);
  const { day, time } = useLiveTime();
  const { online: webOnline, starting: webStarting, start: startWebApp } = useWebAppStatus();

  useEffect(() => {
    onVisibilityChange?.(visible);
  }, [visible, onVisibilityChange]);

  useEffect(() => {
    onLockChange?.(isLocked);
  }, [isLocked, onLockChange]);

  // Proximity detection
  useEffect(() => {
    if (isLocked) {
      setVisible(true);
      return;
    }

    const onMove = (e: MouseEvent) => {
      if (e.clientY <= TRIGGER_PX) {
        if (hideTimer.current) clearTimeout(hideTimer.current);
        setVisible(true);
      } else {
        if (hideTimer.current) clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => setVisible(false), 600);
      }
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [isLocked]);

  // Close year dropdown on outside click
  useEffect(() => {
    if (!yearOpen) return;
    const h = (e: MouseEvent) => {
      if (yearRef.current && !yearRef.current.contains(e.target as Node)) {
        setYearOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [yearOpen]);

  // Sync active with route
  useEffect(() => {
    const match = [...ALL]
      .filter((t) =>
        t.path === "/" ? location.pathname === "/" : location.pathname.startsWith(t.path)
      )
      .sort((a, b) => b.path.length - a.path.length)[0];
    if (match) setActive(match.id);
  }, [location.pathname]);

  const handleSelect = (tab: Tab) => navigate(tab.path);

  const handleNavEnter = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setVisible(true);
  };

  const handleNavLeave = () => {
    if (isLocked) return;
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setVisible(false), 600);
  };

  const yearList: Annee[] = annees ?? [];
  const currentYearId =
    activeAnnee ?? yearList.find((y) => y.active)?.id ?? yearList[0]?.id;
  const currentYear = yearList.find((y) => y.id === currentYearId);

  const sharedSlide: CSSProperties = {
    transform: visible ? "translateY(0)" : "translateY(calc(-100% - 28px))",
    transition: visible
      ? "transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)"
      : "transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
  };

  const glass: CSSProperties = {
    background: "var(--glass-bg)",
    border: "1px solid var(--glass-border)",
    boxShadow: "var(--glass-shadow)",
    backdropFilter: "blur(24px) saturate(160%)",
    WebkitBackdropFilter: "blur(24px) saturate(160%)",
  };

  return (
    <>
      {/* Aurora glow behind nav */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          top: -40,
          left: "50%",
          transform: "translateX(-50%)",
          width: 900,
          height: 160,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, ${ACCENT}22, transparent 70%)`,
          filter: "blur(30px)",
          pointerEvents: "none",
          opacity: visible ? 1 : 0,
          transition: "opacity 320ms ease",
          zIndex: 99,
        }}
      />

      {/* Main nav pill */}
      <div
        onMouseEnter={handleNavEnter}
        onMouseLeave={handleNavLeave}
        style={{
          position: "fixed",
          top: 20,
          left: 24,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: 8,
          borderRadius: 18,
          ...glass,
          ...sharedSlide,
        }}
      >
        {/* Logo / lock toggle */}
        <button
          type="button"
          onClick={() => setIsLocked(!isLocked)}
          title={isLocked ? "Déverrouiller" : "Verrouiller la navigation"}
          style={{
            appearance: "none",
            border: "none",
            cursor: "pointer",
            width: 36,
            height: 36,
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: isLocked ? ACCENT : "var(--nav-hover-bg)",
            color: isLocked ? "#fff" : ACCENT,
            transition: "all 280ms cubic-bezier(.34,1.56,.64,1)",
            boxShadow: isLocked ? `0 4px 12px ${ACCENT}55` : "none",
            marginRight: 4,
          }}
        >
          <img
            src={airAlgerieLogo1}
            alt="Air Algérie"
            style={{
              width: 20,
              height: "auto",
              objectFit: "contain",
              filter: isLocked ? "brightness(0) invert(1)" : "none",
              transition: "filter 280ms ease",
            }}
          />
        </button>

        <Sep />

        <NavBtn tab={HOME} active={active} onSelect={handleSelect} />
        <Sep />
        {GROUP_A.map((t) => (
          <NavBtn key={t.id} tab={t} active={active} onSelect={handleSelect} />
        ))}
        <Sep />
        {GROUP_B.map((t) => (
          <NavBtn key={t.id} tab={t} active={active} onSelect={handleSelect} />
        ))}
        <Sep />
        <NavBtn tab={SETTINGS} active={active} onSelect={handleSelect} />
      </div>

      {/* Right-aligned Extensions */}
      <div
        style={{
          position: "fixed",
          top: 20,
          right: 24,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
        onMouseEnter={handleNavEnter}
        onMouseLeave={handleNavLeave}
      >
        {/* Year switcher */}
        {yearList.length > 0 && currentYear && (
          <div ref={yearRef} style={{ position: "relative", ...sharedSlide }}>
            <button
              type="button"
              onClick={() => setYearOpen((o) => !o)}
              style={{
                appearance: "none",
                cursor: "pointer",
                height: 56,
                padding: "0 16px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                borderRadius: 18,
                fontFamily: "inherit",
                color: "var(--nav-text)",
                ...glass,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "var(--nav-text-muted)",
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                Année
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: "-0.01em",
                }}
              >
                {currentYear.label}
              </div>
              <ChevronDown
                size={14}
                style={{
                  color: "var(--nav-text-muted)",
                  transform: yearOpen ? "rotate(180deg)" : "none",
                  transition: "transform 280ms",
                }}
              />
            </button>

            {yearOpen && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  right: 0,
                  minWidth: 200,
                  padding: 6,
                  borderRadius: 14,
                  background: "var(--glass-bg)",
                  border: "1px solid var(--glass-border)",
                  boxShadow: "var(--shadow-xl)",
                  backdropFilter: "blur(24px) saturate(160%)",
                  WebkitBackdropFilter: "blur(24px) saturate(160%)",
                  zIndex: 20,
                  animation: "fnavAuroraDrop 260ms cubic-bezier(.34,1.56,.64,1)",
                }}
              >
                <style>{`@keyframes fnavAuroraDrop { from { transform: translateY(-6px) scale(.96); opacity: 0; } to { transform: none; opacity: 1; } }`}</style>
                {yearList.map((y) => {
                  const isY = y.id === currentYearId;
                  return (
                    <button
                      key={y.id}
                      type="button"
                      onClick={() => {
                        onYearChange?.(y.id);
                        setYearOpen(false);
                      }}
                      style={{
                        width: "100%",
                        appearance: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: "10px 12px",
                        borderRadius: 10,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        background: isY ? `${ACCENT}11` : "transparent",
                        color: isY ? ACCENT : "var(--nav-text)",
                        fontSize: 13,
                        fontWeight: 600,
                        fontFamily: "inherit",
                        textAlign: "left",
                      }}
                      onMouseEnter={(e) => {
                        if (!isY)
                          e.currentTarget.style.background = "var(--nav-hover-bg)";
                      }}
                      onMouseLeave={(e) => {
                        if (!isY) e.currentTarget.style.background = "transparent";
                      }}
                    >
                      <span>{y.label}</span>
                      {isY && (
                        <div
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: ACCENT,
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Web app CTA */}
        <button
          type="button"
          onClick={() => webOnline ? window.open(WEB_APP_URL, "_blank") : !webStarting && startWebApp()}
          title={webOnline ? "Ouvrir l'application web" : webStarting ? "Démarrage en cours…" : "Démarrer l'application web"}
          style={{
            appearance: "none",
            cursor: "pointer",
            height: 56,
            padding: "0 18px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            borderRadius: 18,
            border: "none",
            fontFamily: "inherit",
            color: "var(--nav-text)",
            transition: "opacity 400ms ease",
            ...glass,
            ...sharedSlide,
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: webOnline ? "#22c55e22" : webStarting ? `${ACCENT}15` : "var(--nav-hover-bg)",
              color: webOnline ? "#22c55e" : webStarting ? ACCENT : "var(--nav-text-muted)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background 400ms ease, color 400ms ease",
            }}
          >
            {webStarting ? (
              <div style={{
                width: 10, height: 10, borderRadius: "50%",
                border: `2px solid currentColor`,
                borderTopColor: "transparent",
                animation: "webAppSpin 0.7s linear infinite",
              }} />
            ) : (
              <Globe size={14} />
            )}
          </div>
          <div style={{ lineHeight: 1 }}>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: webOnline ? "#22c55e" : webStarting ? ACCENT : "var(--nav-text-muted)",
                fontWeight: 700,
                marginBottom: 4,
                display: "flex",
                alignItems: "center",
                gap: 5,
                transition: "color 400ms ease",
              }}
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: webOnline ? "#22c55e" : webStarting ? ACCENT : "var(--nav-text-muted)",
                  transition: "background 400ms ease",
                  flexShrink: 0,
                  animation: webStarting ? "webAppPulse 1s ease infinite" : "none",
                }}
              />
              {webOnline ? "En ligne" : webStarting ? "Démarrage…" : "Démarrer"}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "-0.01em", fontVariantNumeric: "tabular-nums" }}>
              localhost:5173
            </div>
          </div>
          <style>{`
            @keyframes webAppSpin { to { transform: rotate(360deg); } }
            @keyframes webAppPulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
          `}</style>
        </button>

        {/* Time chip */}
        <div
          style={{
            height: 56,
            padding: "0 18px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            borderRadius: 18,
            color: "var(--nav-text)",
            ...glass,
            ...sharedSlide,
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: `${ACCENT}15`,
              color: ACCENT,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Clock size={14} />
          </div>
          <div style={{ lineHeight: 1 }}>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "var(--nav-text-muted)",
                fontWeight: 700,
                marginBottom: 2,
              }}
            >
              {day}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: "-0.01em",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {time}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

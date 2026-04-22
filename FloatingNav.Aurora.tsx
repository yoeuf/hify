import { useState, useEffect, useRef, CSSProperties } from "react";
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
  LucideIcon,
} from "lucide-react";
import airAlgerieLogo1 from "../../assets/logo.png";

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
  { id: "directions", label: "Sous-Directions", icon: Building2,     path: "/directions" },
  { id: "formations", label: "Formations",      icon: GraduationCap, path: "/formations" },
  { id: "personnes",  label: "Personnel",        icon: Users,         path: "/personnes"  },
  { id: "reports",    label: "Rapports",         icon: FileText,      path: "/reports"    },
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
        background: "rgba(10,10,11,0.08)",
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
    gap: 8,
    background: isA
      ? `linear-gradient(135deg, ${ACCENT}, ${ACCENT_DARK})`
      : hovered
      ? "rgba(10,10,11,0.05)"
      : "transparent",
    color: isA ? "#fff" : "rgba(10,10,11,0.65)",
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

/* ── Live clock hook ────────────────────────────────────────────────── */
function useLiveTime(): string {
  const [time, setTime] = useState(() => formatTime(new Date()));
  useEffect(() => {
    const tick = () => setTime(formatTime(new Date()));
    tick();
    // Align the next tick to the start of the next minute, then update every minute.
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
  return time;
}

function formatTime(d: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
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
  const [visible, setVisible] = useState<boolean>(false);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [yearOpen, setYearOpen] = useState<boolean>(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const yearRef = useRef<HTMLDivElement>(null);
  const time = useLiveTime();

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
    background: "rgba(255,255,255,0.55)",
    border: "1px solid rgba(255,255,255,0.7)",
    boxShadow:
      "0 1px 0 rgba(255,255,255,0.8) inset, 0 10px 30px rgba(10,10,11,0.08), 0 2px 6px rgba(10,10,11,0.04)",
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
            background: isLocked ? ACCENT : "rgba(10,10,11,0.04)",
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
                color: "rgba(10,10,11,0.85)",
                ...glass,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "rgba(10,10,11,0.5)",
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
                  color: "rgba(10,10,11,0.5)",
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
                  background: "rgba(255,255,255,0.9)",
                  border: "1px solid rgba(255,255,255,0.9)",
                  boxShadow: "0 20px 60px rgba(10,10,11,0.18)",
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
                        color: isY ? ACCENT : "rgba(10,10,11,0.85)",
                        fontSize: 13,
                        fontWeight: 600,
                        fontFamily: "inherit",
                        textAlign: "left",
                      }}
                      onMouseEnter={(e) => {
                        if (!isY)
                          e.currentTarget.style.background = "rgba(10,10,11,0.04)";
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

        {/* Time chip (was date) */}
        <div
          style={{
            height: 56,
            padding: "0 18px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            borderRadius: 18,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "-0.005em",
            color: "rgba(10,10,11,0.85)",
            fontVariantNumeric: "tabular-nums",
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
          <span>{time}</span>
        </div>
      </div>
    </>
  );
}

import { useState } from "react";
import { T, serif, mono, sans } from "../../lib/tokens";
import ReturnButton from "../../components/ui/ReturnButton";
import PlusRotateButton from "../../components/ui/PlusRotateButton";
import TrashShakeButton from "../../components/ui/TrashShakeButton";
import CheckDrawButton from "../../components/ui/CheckDrawButton";
import DeleteConfirmDialog from "../../components/ui/DeleteConfirmDialog";
import LoginGlobe from "../../components/ui/LoginGlobe";
import { useToast } from "../../components/ui/toast-tsx";
import { 
  PlaneButton, 
  PlaneFlybyButton,
  ArrowSlideButton, 
  BackSlideButton, 
  ImportButton, 
  ExportButton, 
  LoadingButton 
} from "../../components/ui/CollectionButtons";
import { useNavigate } from "react-router-dom";

export default function UILib() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div style={{ maxWidth: 1200, paddingBottom: 100 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 14 }}>
        <ReturnButton onClick={() => navigate("/settings")} />
        <div
          style={{
            fontFamily: mono,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.24em",
            textTransform: "uppercase",
            color: T.muted,
          }}
        >
          Hify · Design System
        </div>
      </div>

      <h1
        style={{
          fontFamily: serif,
          fontSize: 72,
          lineHeight: 0.95,
          letterSpacing: "-0.02em",
          fontWeight: 400,
          color: T.ink,
          margin: 0,
        }}
      >
        UI Library
      </h1>
      
      <p
        style={{
          fontFamily: sans,
          fontSize: 18,
          color: T.ink2,
          lineHeight: 1.5,
          maxWidth: 800,
          margin: "24px 0 60px",
        }}
      >
        A comprehensive collection of all UI components available in the Hify ecosystem.
      </p>

      {/* Specialty Buttons */}
      <section style={{ marginBottom: 80 }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, marginBottom: 32, color: T.ink }}>Specialty Buttons</h2>
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", 
          gap: 24,
          padding: 40,
          background: T.surface,
          borderRadius: 20,
          border: `1px solid ${T.border}`
        }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <PlusRotateButton onClick={() => addToast({ title: "Action", description: "Plus button clicked", tone: "info" })} />
            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>PlusRotateButton</span>
          </div>
          
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <TrashShakeButton onClick={() => addToast({ title: "Action", description: "Trash button clicked", tone: "critical" })} />
            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>TrashShakeButton</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <CheckDrawButton onClick={() => addToast({ title: "Action", description: "Check button clicked", tone: "positive" })} />
            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>CheckDrawButton</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <ReturnButton onClick={() => addToast({ title: "Action", description: "Return button clicked" })} />
            <span style={{ fontFamily: mono, fontSize: 10, color: T.muted }}>ReturnButton</span>
          </div>
        </div>
      </section>

      {/* Collection Buttons */}
      <section style={{ marginBottom: 80 }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, marginBottom: 32, color: T.ink }}>Collection Buttons</h2>
        <div style={{ 
          display: "flex",
          flexDirection: "column",
          gap: 40,
          padding: 40,
          background: T.surface,
          borderRadius: 20,
          border: `1px solid ${T.border}`
        }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
            <PlaneButton label="Solid Plane" variant="solid" />
            <PlaneButton label="Ghost Ticket" variant="ticket" />
            <PlaneButton label="Flight" variant="split" destination="ALG → CDG" />
            <PlaneFlybyButton label="Plane Flyby" />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
            <ArrowSlideButton label="Next Step" />
            <BackSlideButton label="Go Back" />
            <ImportButton label="Import Data" />
            <ExportButton label="Export Results" />
            <LoadingButton label="Save Changes" />
          </div>
        </div>
      </section>

      {/* Feedback & Overlays */}
      <section style={{ marginBottom: 80 }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, marginBottom: 32, color: T.ink }}>Feedback & Overlays</h2>
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "1fr 1fr", 
          gap: 24,
        }}>
          {/* Toasts */}
          <div style={{ 
            padding: 40,
            background: T.surface,
            borderRadius: 20,
            border: `1px solid ${T.border}`,
            display: "flex",
            flexDirection: "column",
            gap: 16
          }}>
            <h3 style={{ fontFamily: sans, fontSize: 16, marginBottom: 8 }}>Toast Notifications</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <button 
                onClick={() => addToast({ title: "Success", description: "Operation completed successfully", tone: "positive" })}
                style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#E8F5E9", color: "#2E7D32", cursor: "pointer", fontFamily: sans, fontWeight: 600 }}
              >
                Positive
              </button>
              <button 
                onClick={() => addToast({ title: "Error", description: "Something went wrong", tone: "critical" })}
                style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#FFEBEE", color: "#C62828", cursor: "pointer", fontFamily: sans, fontWeight: 600 }}
              >
                Critical
              </button>
              <button 
                onClick={() => addToast({ title: "Information", description: "New update available", tone: "info" })}
                style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#E3F2FD", color: "#1565C0", cursor: "pointer", fontFamily: sans, fontWeight: 600 }}
              >
                Info
              </button>
            </div>
          </div>

          {/* Dialogs */}
          <div style={{ 
            padding: 40,
            background: T.surface,
            borderRadius: 20,
            border: `1px solid ${T.border}`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: 16
          }}>
            <h3 style={{ fontFamily: sans, fontSize: 16, marginBottom: 8 }}>Dialogs</h3>
            <button 
              onClick={() => setDeleteOpen(true)}
              style={{ 
                padding: "12px 24px", 
                borderRadius: 12, 
                border: `1px solid ${T.border}`, 
                background: "#fff", 
                cursor: "pointer", 
                fontFamily: sans, 
                fontWeight: 600,
                boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
              }}
            >
              Open Delete Dialog
            </button>
          </div>
        </div>
      </section>

      {/* Visualizations */}
      <section style={{ marginBottom: 80 }}>
        <h2 style={{ fontFamily: serif, fontSize: 32, marginBottom: 32, color: T.ink }}>Visualizations</h2>
        <div style={{ 
          padding: "60px 40px",
          background: "#100E0C",
          borderRadius: 20,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 24,
          overflow: "hidden"
        }}>
          <div style={{ height: 400, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LoginGlobe size={400} />
          </div>
          <span style={{ fontFamily: mono, fontSize: 10, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.2em" }}>LoginGlobe Component</span>
        </div>
      </section>

      {/* Color Palette */}
      <section>
        <h2 style={{ fontFamily: serif, fontSize: 32, marginBottom: 32, color: T.ink }}>Color Palette</h2>
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", 
          gap: 16 
        }}>
          {Object.entries(T).map(([key, value]) => (
            <div key={key} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ 
                height: 60, 
                background: value, 
                borderRadius: 8, 
                border: `1px solid ${T.borderStrong}` 
              }} />
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700 }}>{key}</div>
              <div style={{ fontFamily: mono, fontSize: 9, color: T.muted }}>{value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Overlays */}
      <DeleteConfirmDialog 
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          addToast({ title: "Deleted", description: "Item has been removed permanentely", tone: "positive" });
          setDeleteOpen(false);
        }}
        title="Sample Deletion"
        description="This is a demonstration of the DeleteConfirmDialog. Are you sure you want to proceed?"
      />
    </div>
  );
}

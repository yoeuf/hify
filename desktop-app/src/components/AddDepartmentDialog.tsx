import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDepartment } from "../lib/departments";
import { T, sans, mono, serif } from "../lib/tokens";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function AddDepartmentDialog({ open, onClose }: Props) {
  const [draft, setDraft] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setDraft("");
  }, [open]);

  if (!open) return null;

  return (
    <div
      onMouseDown={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(24,22,15,0.32)",
        backdropFilter: "blur(2px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 300,
      }}
    >
      <form
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          const dept = addDepartment(draft);
          if (!dept) return;
          onClose();
          navigate(`/departments/${dept.id}`);
        }}
        style={{
          width: 420,
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          padding: 20,
          boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
        }}
      >
        <div
          style={{
            fontFamily: mono,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: T.muted,
            marginBottom: 6,
          }}
        >
          New department
        </div>
        <h2
          style={{
            fontFamily: serif,
            fontSize: 26,
            fontWeight: 400,
            color: T.ink,
            margin: "0 0 16px",
          }}
        >
          Name the department
        </h2>
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          placeholder="e.g. Sous-Direction PNT"
          style={{
            width: "100%",
            padding: "10px 12px",
            fontFamily: sans,
            fontSize: 14,
            color: T.ink,
            background: T.bg,
            border: `1px solid ${T.borderStrong}`,
            borderRadius: 8,
            outline: "none",
          }}
        />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 14px",
              fontFamily: sans,
              fontSize: 13,
              fontWeight: 600,
              color: T.ink2,
              background: "transparent",
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!draft.trim()}
            style={{
              padding: "8px 14px",
              fontFamily: sans,
              fontSize: 13,
              fontWeight: 600,
              color: "white",
              background: T.primary,
              border: "none",
              borderRadius: 8,
              cursor: draft.trim() ? "pointer" : "not-allowed",
              opacity: draft.trim() ? 1 : 0.5,
            }}
          >
            Add
          </button>
        </div>
      </form>
    </div>
  );
}

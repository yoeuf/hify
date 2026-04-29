import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import CheckDrawButton from "../ui/CheckDrawButton";
import { useToast } from "../ui/toast-tsx";
import "./AddDepartmentDialog.css";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function AddDepartmentDialog({ open, onClose }: Props) {
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      setDraft("");
      document.body.style.overflow = "unset";
    }
    return () => { document.body.style.overflow = "unset"; };
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    setSaving(true);
    try {
      const dept = await api.departments.create({ name });
      await qc.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Direction créée", { description: `"${name}" a été ajoutée.` });
      onClose();
      navigate(`/departments/${dept.id}`);
    } catch (err) {
      toast.error("Erreur", { description: err instanceof Error ? err.message : "Impossible de créer la direction." });
      setSaving(false);
    }
  }

  return (
    <div className="add-dept-overlay" onMouseDown={onClose}>
      <form
        className="add-dept-modal hify-glass"
        style={{ maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column" }}
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="add-dept-eyebrow">Nouvelle direction</div>
        <h2 className="add-dept-title">Nommer la direction</h2>
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          placeholder="ex. Sous-Direction PNT"
          className="add-dept-input"
          disabled={saving}
        />
        <div className="add-dept-actions">
          <button
            type="button"
            onClick={onClose}
            className="add-dept-btn-cancel"
            disabled={saving}
          >
            Annuler
          </button>
          <CheckDrawButton
            type="submit"
            disabled={!draft.trim() || saving}
            label={saving ? "Création…" : "Ajouter"}
            compact
          />
        </div>
      </form>
    </div>
  );
}

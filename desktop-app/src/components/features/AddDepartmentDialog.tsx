import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDepartment } from "../../lib/departments";
import CheckDrawButton from "../ui/CheckDrawButton";
import { useToast } from "../ui/toast-tsx";
import "./AddDepartmentDialog.css";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function AddDepartmentDialog({ open, onClose }: Props) {
  const [draft, setDraft] = useState("");
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    if (!open) setDraft("");
  }, [open]);

  if (!open) return null;

  return (
    <div className="add-dept-overlay" onMouseDown={onClose}>
      <form
        className="add-dept-modal"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          const dept = addDepartment(draft);
          if (!dept) return;
          toast.success("Department created", { description: `"${draft}" has been added.` });
          onClose();
          navigate(`/departments/${dept.id}`);
        }}
      >
        <div className="add-dept-eyebrow">New department</div>
        <h2 className="add-dept-title">Name the department</h2>
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          placeholder="e.g. Sous-Direction PNT"
          className="add-dept-input"
        />
        <div className="add-dept-actions">
          <button
            type="button"
            onClick={onClose}
            className="add-dept-btn-cancel"
          >
            Cancel
          </button>
          <CheckDrawButton
            type="submit"
            disabled={!draft.trim()}
            label="Add"
            compact
          />
        </div>
      </form>
    </div>
  );
}

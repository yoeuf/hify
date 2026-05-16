import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { X, Building2 } from "lucide-react";
import { api } from "../../lib/api";
import { useToast } from "../ui/toast-tsx";
import { Card } from "../ui/card";
import { Heading, Text } from "../ui/Typography";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { Stack } from "../layout/Stack";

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
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-8">
      <div onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-xl animate-in fade-in duration-500" />
      <Card
        theme="white"
        interactive={false}
        width="100%"
        height="auto"
        config={{ radius: 40 }}
        className="relative max-w-[580px] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500"
      >
        <div className="flex items-center justify-between p-10 border-b border-[var(--border)] bg-black/[0.01]">
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 rounded-3xl bg-[var(--accent-crimson)] flex items-center justify-center text-white shadow-xl shadow-[var(--accent-crimson)]/20">
              <Building2 size={32} strokeWidth={1.5} />
            </div>
            <Heading level={2} className="text-3xl tracking-tight">Nouvelle direction</Heading>
          </div>
          <Button variant="ghost" onClick={onClose} className="w-12 h-12">
            <X size={20} className="opacity-55" />
          </Button>
        </div>

        <form className="p-12" onSubmit={handleSubmit}>
          <Stack gap={40}>
            <div>
              <Text variant="small" weight={800} className="uppercase tracking-[0.2em] mb-4 opacity-50 block">Identification</Text>
              <Input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && onClose()}
                placeholder="ex. Sous-Direction PNT"
                className="text-2xl font-serif h-20 rounded-3xl bg-black/[0.02] border-transparent focus:bg-white shadow-inner focus:shadow-2xl transition-all duration-500 px-8"
                disabled={saving}
              />
            </div>

            <div className="flex gap-6 pt-10 border-t border-[var(--border)]">
              <Button 
                variant="ghost" 
                type="button"
                className="flex-1 h-14 uppercase font-black text-[10px] tracking-widest" 
                onClick={onClose}
                disabled={saving}
              >
                Annuler
              </Button>
              <Button
                variant="primary"
                type="submit"
                className="flex-[2] h-14 shadow-xl shadow-[var(--accent-crimson)]/20 text-sm font-black tracking-widest"
                disabled={!draft.trim() || saving}
                isLoading={saving}
              >
                {saving ? "Création…" : "Ajouter la direction"}
              </Button>
            </div>
          </Stack>
        </form>
      </Card>
    </div>
  );
}

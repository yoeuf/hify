import { Button, Modal } from "@hify/ui";
import { useState, useEffect, useMemo } from "react";
import { invoke } from "@tauri-apps/api/core";
import { PersonImport } from "../../components/PersonImport";
import Select from "../../components/common/Select";

export default function CreatePersonne({ onRefresh, onClose }) {
  const [sousDirections, setSousDirections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [personne, setPersonne] = useState({ name: "", speciality: "", grade: "", sous_direction_id: "" });
  
  const gradeOptions = [
    { value: "C", label: "Cadre (C)" },
    { value: "M", label: "Maîtrise (M)" },
    { value: "E", label: "Exécution (E)" },
    { value: "T", label: "Technique (T)" }
  ];

  const sdOptions = useMemo(() => [
    ...sousDirections.map(sd => ({ value: sd.id, label: sd.name }))
  ], [sousDirections]);

  useEffect(() => {
    invoke("get_sous_directions").then(setSousDirections);
  }, []);

  const showMessage = (msg, type = "success") => {
    setMessage({ text: msg, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSuccess = (msg) => {
    showMessage(msg);
    if (onRefresh) onRefresh();
    // Optional: close modal on success after delay if not mass importing
  };

  const handleSubmitPersonne = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const p = { 
        id: null, 
        name: personne.name, 
        speciality: personne.speciality || null,
        grade: personne.grade || null,
        sous_direction_id: personne.sous_direction_id ? parseInt(personne.sous_direction_id) : null 
      };
      await invoke("create_persone", { p });
      setPersonne({ name: "", speciality: "", grade: "", sous_direction_id: "" });
      handleSuccess("Agent ajouté avec succès !");
    } catch (e) { showMessage("Erreur: " + e, "error"); }
    finally { setLoading(false); }
  };

  const inputStyle = "w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all shadow-sm";
  const labelStyle = "text-[10px] font-black uppercase tracking-[2px] text-text-muted mb-1.5 block opacity-80";

  return (
    <Modal isOpen={true} onClose={onClose} title="Ajouter du Personnel" maxWidth="max-w-2xl">
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {message && (
          <div className={`px-6 py-3 rounded-xl shadow-lg border font-bold text-sm ${message.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
            {message.text}
          </div>
        )}

        <div className="space-y-8">
          <div className="bg-surface p-6 border-dashed border-primary/30 border rounded-2xl shadow-sm">
            <PersonImport onImportComplete={handleSuccess} showMessage={showMessage} />
          </div>
          
          <div className="bg-surface">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6 opacity-40">Formulaire Manuel</h3>
            <form onSubmit={handleSubmitPersonne} className="space-y-4">
              <div>
                <label className={labelStyle}>Nom & Prénom</label>
                <input className={inputStyle} value={personne.name} onChange={e => setPersonne({...personne, name: e.target.value})} required autoFocus />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelStyle}>Spécialité</label>
                  <input className={inputStyle} value={personne.speciality} onChange={e => setPersonne({...personne, speciality: e.target.value})} />
                </div>
                <div>
                  <Select 
                    label="Grade"
                    options={gradeOptions}
                    value={personne.grade}
                    placeholder="Sélectionner..."
                    onChange={val => setPersonne({...personne, grade: val})}
                  />
                </div>
              </div>
              <div>
                <Select 
                  label="Sous-Direction"
                  options={sdOptions}
                  value={personne.sous_direction_id}
                  placeholder="Aucune"
                  onChange={val => setPersonne({...personne, sous_direction_id: val})}
                />
              </div>
              <Button 
                type="submit" 
                variant="primary"
                isLoading={loading}
                className="!w-full !bg-primary !text-white !font-black !py-4 !rounded-xl !uppercase !text-[11px] !tracking-widest !shadow-md !h-auto"
              >
                Enregistrer l'agent
              </Button>
            </form>
          </div>
        </div>
      </div>
    </Modal>
  );
}

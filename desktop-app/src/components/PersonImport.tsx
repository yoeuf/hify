import React from "react";
import { Upload } from "lucide-react";
import { Button } from "@hify/ui";

interface PersonImportProps {
  onImportComplete: (msg: string) => void;
  showMessage: (msg: string, type?: "success" | "error") => void;
}

export const PersonImport: React.FC<PersonImportProps> = ({ onImportComplete, showMessage }) => {
  return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <div style={{ 
        width: 48, height: 48, borderRadius: 12, background: 'rgba(228,36,28,0.05)', 
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#E4241C',
        margin: '0 auto 16px'
      }}>
        <Upload size={24} />
      </div>
      <h4 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 22, margin: '0 0 8px' }}>Importation Massive</h4>
      <p style={{ fontSize: 13, color: 'rgba(20,18,16,0.5)', marginBottom: 20 }}>
        Téléchargez un fichier Excel ou CSV pour ajouter plusieurs agents.
      </p>
      <Button variant="secondary" size="md" className="!w-full">
        Sélectionner un fichier
      </Button>
    </div>
  );
};

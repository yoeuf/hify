import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { api } from '../../lib/api';
import { 
  FileSpreadsheet, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  Upload, 
  X,
  ChevronRight,
  Info,
  Download
} from 'lucide-react';
import { 
  Button,
  Badge,
  Card,
  Table,
  triggerToast
} from "@hify/ui";

const T = {
  bg: "var(--background)",
  surface: "var(--surface)",
  ink: "var(--text-primary)",
  ink2: "var(--text-secondary)",
  muted: "var(--text-muted)",
  primary: "var(--primary)",
  border: "var(--border)",
  error: "var(--error, #ef4444)",
  success: "var(--success, #22c55e)",
};

const ExcelImport = ({ onComplete }) => {
  const [stage, setStage] = useState('idle'); // idle, preview, importing, done
  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [lookupData, setLookupData] = useState({
    trainings: [],
    departments: [],
    years: []
  });
  const [isLoadingLookups, setIsLoadingLookups] = useState(true);
  const [importProgress, setImportProgress] = useState(0);
  const [results, setResults] = useState({ success: 0, failed: 0, errors: [] });
  
  const fileInputRef = useRef(null);

  // Load lookup data for mapping
  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [t, d, y] = await Promise.all([
          api.trainings.list(),
          api.departments.list(),
          api.years.list()
        ]);
        setLookupData({ trainings: t, departments: d, years: y });
      } catch (err) {
        console.error("Failed to load lookup data", err);
        triggerToast("Erreur lors du chargement des données de référence", "error");
      } finally {
        setIsLoadingLookups(false);
      }
    };
    loadLookups();
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      parseFile(selectedFile);
    }
  };

  const parseFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
        
        const validated = validateAndMap(jsonData);
        setParsedRows(validated);
        setStage('preview');
      } catch (err) {
        console.error("Parse error", err);
        triggerToast("Erreur lors de la lecture du fichier Excel", "error");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const validateAndMap = (rows) => {
    return rows.map((row, index) => {
      const errors = [];
      const data = {};

      // Helper to find column by multiple possible names
      const getVal = (possibleNames) => {
        const key = Object.keys(row).find(k => 
          possibleNames.some(pn => k.toLowerCase().includes(pn.toLowerCase()))
        );
        return key ? row[key] : null;
      };

      // 1. Map Year
      const yearVal = getVal(['année', 'annee', 'year', 'exercice']);
      if (!yearVal) {
        errors.push("Année manquante");
      } else {
        const year = lookupData.years.find(y => String(y.value) === String(yearVal));
        if (!year) errors.push(`Année "${yearVal}" non trouvée dans la base`);
        else data.year_id = year.id;
      }

      // 2. Map Department
      const deptVal = getVal(['structure', 'département', 'departement', 'unité', 'unite', 'dept']);
      if (!deptVal) {
        errors.push("Structure/Département manquant");
      } else {
        const dept = lookupData.departments.find(d => 
          d.name.toLowerCase() === String(deptVal).toLowerCase().trim()
        );
        if (!dept) errors.push(`Structure "${deptVal}" non trouvée dans la base`);
        else data.department_id = dept.id;
      }

      // 3. Map Training
      const trainingVal = getVal(['intitulé', 'intitule', 'formation', 'training', 'objet']);
      if (!trainingVal) {
        errors.push("Intitulé de formation manquant");
      } else {
        const training = lookupData.trainings.find(t => 
          t.title.toLowerCase() === String(trainingVal).toLowerCase().trim()
        );
        if (!training) errors.push(`Formation "${trainingVal}" non trouvée dans le catalogue`);
        else data.training_id = training.id;
      }

      // 4. Duration
      const durationVal = getVal(['durée', 'duree', 'jours', 'duration']);
      const duration = parseInt(durationVal);
      if (isNaN(duration) || duration <= 0) data.duration_days = 1; // default
      else data.duration_days = duration;

      // 5. Status
      const statusVal = String(getVal(['statut', 'status', 'état', 'etat']) || '').toLowerCase();
      if (statusVal.includes('approuv') || statusVal.includes('valid') || statusVal.includes('ok')) data.status = 'approved';
      else if (statusVal.includes('termin') || statusVal.includes('compl')) data.status = 'completed';
      else if (statusVal.includes('annul') || statusVal.includes('reject')) data.status = 'cancelled';
      else data.status = 'pending';

      // 6. Extras
      data.is_reallocated = false;
      data.notes = `Importé via plan de formation (${new Date().toLocaleDateString()})`;
      const noteVal = getVal(['note', 'observation', 'remarque']);
      if (noteVal) data.notes += ` - ${noteVal}`;

      return {
        original: row,
        mapped: data,
        errors,
        isValid: errors.length === 0,
        index
      };
    });
  };

  const startImport = async () => {
    const toImport = parsedRows.filter(r => r.isValid);
    if (toImport.length === 0) {
      triggerToast("Aucune ligne valide à importer", "warning");
      return;
    }

    setStage('importing');
    let success = 0;
    let failed = 0;
    const importErrors = [];

    for (let i = 0; i < toImport.length; i++) {
      const row = toImport[i];
      try {
        await api.trainingAssignments.create(row.mapped);
        success++;
      } catch (err) {
        failed++;
        importErrors.push(`Ligne ${row.index + 2}: ${err.message}`);
      }
      setImportProgress(Math.round(((i + 1) / toImport.length) * 100));
    }

    setResults({ success, failed, errors: importErrors });
    setStage('done');
    if (onComplete) onComplete();
  };

  const downloadTemplate = () => {
    const headers = [["Année", "Structure", "Intitulé de la formation", "Durée (jours)", "Statut", "Observations"]];
    const ws = XLSX.utils.aoa_to_sheet(headers);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "Plan_Formation_Template.xlsx");
  };

  const reset = () => {
    setStage('idle');
    setFile(null);
    setParsedRows([]);
    setImportProgress(0);
    setResults({ success: 0, failed: 0, errors: [] });
  };

  if (isLoadingLookups) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <Loader2 className="animate-spin" style={{ margin: '0 auto 16px', color: T.primary }} />
        <p style={{ fontFamily: 'Inter', fontSize: 14, color: T.muted }}>Préparation des données de référence...</p>
      </div>
    );
  }

  return (
    <Card style={{ padding: 0, overflow: 'hidden', border: `1px solid ${T.border}` }}>
      {/* Header */}
      <div style={{ padding: '24px 32px', borderBottom: `1px solid ${T.border}`, background: 'rgba(24,22,15,0.02)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(24,22,15,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.primary }}>
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontFamily: 'Instrument Serif', fontSize: 24, fontWeight: 400 }}>Import Plan de Formation</h3>
              <p style={{ margin: 0, fontSize: 13, color: T.muted }}>Convertissez vos fichiers Excel en affectations de formation</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={downloadTemplate} leftIcon={<Download size={14} />}>
            Modèle Excel
          </Button>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 32 }}>
        {stage === 'idle' && (
          <div 
            style={{ 
              border: `2px dashed ${T.border}`, 
              borderRadius: 16, 
              padding: '60px 40px', 
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onClick={() => fileInputRef.current.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const droppedFile = e.dataTransfer.files[0];
              if (droppedFile) {
                setFile(droppedFile);
                parseFile(droppedFile);
              }
            }}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              accept=".xlsx, .xls"
              onChange={handleFileSelect}
            />
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(24,22,15,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: T.muted }}>
              <Upload size={32} />
            </div>
            <h4 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>Cliquez ou glissez un fichier</h4>
            <p style={{ margin: 0, fontSize: 14, color: T.muted }}>Supporte les formats .xlsx et .xls</p>
            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center', gap: 8 }}>
              <Badge variant="secondary">Année</Badge>
              <Badge variant="secondary">Structure</Badge>
              <Badge variant="secondary">Intitulé</Badge>
              <Badge variant="secondary">Durée</Badge>
            </div>
          </div>
        )}

        {stage === 'preview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <Badge style={{ background: T.success + '20', color: T.success }}>
                  {parsedRows.filter(r => r.isValid).length} Valides
                </Badge>
                {parsedRows.filter(r => !r.isValid).length > 0 && (
                  <Badge style={{ background: T.error + '20', color: T.error }}>
                    {parsedRows.filter(r => !r.isValid).length} Erreurs
                  </Badge>
                )}
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <Button variant="secondary" onClick={reset}>Annuler</Button>
                <Button variant="primary" onClick={startImport} disabled={parsedRows.filter(r => r.isValid).length === 0}>
                  Démarrer l'importation
                </Button>
              </div>
            </div>

            <div style={{ maxHeight: 400, overflow: 'auto', border: `1px solid ${T.border}`, borderRadius: 12 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead style={{ background: 'rgba(24,22,15,0.02)', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: `1px solid ${T.border}` }}>Ligne</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: `1px solid ${T.border}` }}>Formation</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: `1px solid ${T.border}` }}>Structure</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: `1px solid ${T.border}` }}>Année</th>
                    <th style={{ textAlign: 'center', padding: '12px 16px', borderBottom: `1px solid ${T.border}` }}>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map((row, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${T.border}`, background: row.isValid ? 'transparent' : 'rgba(239, 68, 68, 0.05)' }}>
                      <td style={{ padding: '12px 16px', color: T.muted }}>{i + 2}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 500 }}>{row.original['Intitulé de la formation'] || row.original['Formation'] || '—'}</div>
                        {!row.isValid && row.errors.filter(e => e.includes('Formation')).map((e, ei) => (
                          <div key={ei} style={{ fontSize: 11, color: T.error, marginTop: 2 }}>{e}</div>
                        ))}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div>{row.original['Structure'] || row.original['Département'] || '—'}</div>
                        {!row.isValid && row.errors.filter(e => e.includes('Structure')).map((e, ei) => (
                          <div key={ei} style={{ fontSize: 11, color: T.error, marginTop: 2 }}>{e}</div>
                        ))}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div>{row.original['Année'] || row.original['Exercice'] || '—'}</div>
                        {!row.isValid && row.errors.filter(e => e.includes('Année')).map((e, ei) => (
                          <div key={ei} style={{ fontSize: 11, color: T.error, marginTop: 2 }}>{e}</div>
                        ))}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        {row.isValid ? (
                          <CheckCircle2 size={18} style={{ color: T.success }} />
                        ) : (
                          <AlertCircle size={18} style={{ color: T.error }} title={row.errors.join('\n')} />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {stage === 'importing' && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Loader2 className="animate-spin" size={48} style={{ color: T.primary, margin: '0 auto 24px' }} />
            <h4 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 600 }}>Importation en cours...</h4>
            <div style={{ maxWidth: 300, margin: '0 auto' }}>
              <div style={{ height: 8, width: '100%', background: 'rgba(24,22,15,0.05)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                <div style={{ height: '100%', width: `${importProgress}%`, background: T.primary, transition: 'width 0.3s' }} />
              </div>
              <div style={{ fontSize: 12, color: T.muted }}>{importProgress}% complété</div>
            </div>
          </div>
        )}

        {stage === 'done' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: results.failed === 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
              {results.failed === 0 ? (
                <CheckCircle2 size={32} style={{ color: T.success }} />
              ) : (
                <Info size={32} style={{ color: T.primary }} />
              )}
            </div>
            <h4 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 600 }}>Importation Terminée</h4>
            <p style={{ margin: '0 0 24px', color: T.muted }}>
              {results.success} affectations créées avec succès.
              {results.failed > 0 && ` ${results.failed} échecs.`}
            </p>

            {results.errors.length > 0 && (
              <div style={{ textAlign: 'left', background: 'rgba(239, 68, 68, 0.05)', padding: 16, borderRadius: 12, marginBottom: 24, maxHeight: 200, overflow: 'auto' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: T.error, marginBottom: 8, textTransform: 'uppercase' }}>Erreurs d'importation</div>
                {results.errors.map((err, i) => (
                  <div key={i} style={{ fontSize: 12, color: T.error, marginBottom: 4 }}>• {err}</div>
                ))}
              </div>
            )}

            <Button variant="primary" onClick={reset}>Importer un autre fichier</Button>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ExcelImport;

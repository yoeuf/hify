import React, { useState } from 'react';
import { Download, FileText, FileSpreadsheet, FileJson } from 'lucide-react';
import Button from './Button';

export interface ExportWidgetProps {
  onExport?: (type: 'pdf' | 'excel' | 'json') => Promise<void> | void;
  title?: string;
}

const ExportWidget: React.FC<ExportWidgetProps> = ({ onExport, title = "Exporter les données" }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportType, setExportType] = useState<'pdf' | 'excel' | 'json' | null>(null);

  const handleExport = async (type: 'pdf' | 'excel' | 'json') => {
    setIsExporting(true);
    setExportType(type);
    try {
      if (onExport) {
        // Simulate delay if it's not a real promise
        await new Promise(r => setTimeout(r, 600));
        await onExport(type); 
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  };

  return (
    <div className="flex items-center bg-[var(--surface-hover)] border border-[var(--border)] rounded-2xl p-1.5 shadow-inner">
      <div className="px-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)] border-r border-[var(--border)] mr-2 shrink-0 h-6">
        <Download size={14} />
        {title}
      </div>
      
      <div className="flex items-center gap-1.5">
        <Button 
          variant="ghost"
          size="icon"
          onClick={() => handleExport('pdf')}
          isLoading={isExporting && exportType === 'pdf'}
          className="!flex !items-center !justify-center !w-10 !h-10 !rounded-xl !bg-[var(--surface)] !border !border-[var(--border)] hover:!border-red-500/50 hover:!bg-red-500/10 !text-red-600 !transition-all active:!scale-95 !p-0"
          title="Exporter en PDF"
          leftIcon={<FileText size={16} />}
        />
        <Button 
          variant="ghost"
          size="icon"
          onClick={() => handleExport('excel')}
          isLoading={isExporting && exportType === 'excel'}
          className="!flex !items-center !justify-center !w-10 !h-10 !rounded-xl !bg-[var(--surface)] !border !border-[var(--border)] hover:!border-emerald-500/50 hover:!bg-emerald-500/10 !text-emerald-600 !transition-all active:!scale-95 !p-0"
          title="Exporter en Excel"
          leftIcon={<FileSpreadsheet size={16} />}
        />
        <Button 
          variant="ghost"
          size="icon"
          onClick={() => handleExport('json')}
          isLoading={isExporting && exportType === 'json'}
          className="!flex !items-center !justify-center !w-10 !h-10 !rounded-xl !bg-[var(--surface)] !border !border-[var(--border)] hover:!border-blue-500/50 hover:!bg-blue-500/10 !text-blue-600 !transition-all active:!scale-95 !p-0"
          title="Exporter en JSON"
          leftIcon={<FileJson size={16} />}
        />
      </div>
    </div>
  );
};

export default ExportWidget;

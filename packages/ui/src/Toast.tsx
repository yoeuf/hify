import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import Button from './Button';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastData {
  message: string;
  type: ToastType;
  duration: number;
  id: number;
}

// Custom event to trigger toasts from anywhere
export const triggerToast = (message: string, type: ToastType = 'info', duration = 3000) => {
  const event = new CustomEvent('app-toast', { detail: { message, type, duration, id: Date.now() } });
  window.dispatchEvent(event);
};

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  useEffect(() => {
    const handleToast = (e: any) => {
      const toast = e.detail;
      setToasts(prev => [...prev, toast]);
      
      if (toast.duration > 0) {
        setTimeout(() => {
          removeToast(toast.id);
        }, toast.duration);
      }
    };

    window.addEventListener('app-toast', handleToast);
    return () => window.removeEventListener('app-toast', handleToast);
  }, []);

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return createPortal(
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
      ))}
    </div>,
    document.body
  );
};

interface ToastItemProps {
  toast: ToastData;
  onClose: () => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onClose }) => {
  const icons = {
    success: <CheckCircle2 size={18} className="text-[#059669]" />,
    error: <AlertCircle size={18} className="text-[var(--danger)]" />,
    info: <Info size={18} className="text-[#2563EB]" />,
  };

  const borders = {
    success: 'border-[rgba(5,150,105,0.3)]',
    error: 'border-[rgba(228,36,28,0.3)]',
    info: 'border-[rgba(37,99,235,0.3)]',
  };

  return (
    <div className={`pointer-events-auto flex items-center gap-3 px-4 py-3 bg-[var(--surface)] border ${borders[toast.type]} rounded-[12px] shadow-[var(--shadow-xl)] animate-in slide-in-from-right-8 fade-in duration-300`}>
      <div className="shrink-0">{icons[toast.type]}</div>
      <div className="text-sm font-semibold text-[var(--text-primary)]">{toast.message}</div>
      <Button 
        variant="ghost"
        size="icon"
        onClick={onClose}
        className="!ml-4 !p-1 !text-[var(--text-muted)] hover:!bg-[var(--surface-hover)] !rounded-md !transition-colors focus:!outline-none !w-7 !h-7"
        leftIcon={<X size={14} />}
      />
    </div>
  );
};

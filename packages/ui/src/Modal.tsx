import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import Button from './Button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, footer, maxWidth = 'max-w-xl' }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose} 
      />
      
      <div className={`relative w-full ${maxWidth} bg-[var(--surface)] border border-[var(--border)] rounded-[24px] shadow-[var(--shadow-xl)] animate-in fade-in zoom-in-95 duration-300 overflow-hidden flex flex-col max-h-[90vh] slide-in-bottom`}>
        {title && (
          <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border)] bg-[var(--surface)] z-10 sticky top-0">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">{title}</h2>
            <Button 
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="!p-2 !rounded-full hover:!bg-[var(--surface-hover)] !text-[var(--text-muted)] hover:!text-[var(--text-primary)] !transition-all active:!scale-95 focus:!outline-none focus:!ring-2 focus:!ring-[var(--primary)] !w-9 !h-9"
              leftIcon={<X size={20} />}
            />
          </div>
        )}
        
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-[var(--background)]">
          {children}
        </div>

        {footer && (
          <div className="px-6 py-4 border-t border-[var(--border)] bg-[var(--surface)] z-10 sticky bottom-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default Modal;

import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Lock, ShieldAlert } from 'lucide-react';
import { sans, mono, serif, T as Token } from '../../lib/tokens';
import { useAuthStore } from '../../store/auth';
import TrashShakeButton from './TrashShakeButton';
import ReturnButton from './ReturnButton';

const BASE = "http://localhost:3011";

export interface DeleteConfirmDialogProps {
  /** Controlled open state. */
  open: boolean;
  /** Callback when user cancels or clicks outside. */
  onClose: () => void;
  /** Callback when user confirms deletion. */
  onConfirm: () => void;
  /** Title of the deletion (e.g. "Delete Department"). */
  title?: string;
  /** Description or name of the item being deleted. */
  description?: string;
  /** Label for the delete button. Default: "Delete Permanently". */
  confirmLabel?: string;
  /** Whether a deletion is currently in progress (shows loading). */
  loading?: boolean;
  /** Whether to require a password to enable deletion. */
  requirePassword?: boolean;
}

const DeleteConfirmDialog: React.FC<DeleteConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title = "Confirm Deletion",
  description = "This action cannot be undone. All related data will be lost.",
  confirmLabel = "Delete Permanently",
  loading = false,
  requirePassword = true,
}) => {
  const [password,   setPassword]   = useState("");
  const [isWrong,    setIsWrong]    = useState(false);
  const [verifying,  setVerifying]  = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setPassword("");
      setIsWrong(false);
      setTimeout(() => inputRef.current?.focus(), 400);
    }
  }, [open]);

  const handleConfirm = async () => {
    if (!requirePassword) {
      onConfirm();
      return;
    }
    if (!password) return;

    setVerifying(true);
    try {
      const username = useAuthStore.getState().user?.username || "admin";
      const res = await fetch(`${BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        onConfirm();
      } else {
        setIsWrong(true);
        setPassword("");
      }
    } catch {
      setIsWrong(true);
    } finally {
      setVerifying(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleConfirm();
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const busy = loading || verifying;

  return (
    <AnimatePresence>
      {open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(16, 14, 12, 0.4)',
              backdropFilter: 'blur(8px)',
            }}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 440,
              background: '#FFFFFF',
              borderRadius: 20,
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 32px 64px -16px rgba(0,0,0,0.2), 0 16px 32px -8px rgba(0,0,0,0.1)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Warning Header */}
            <div style={{
              padding: '32px 32px 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 16
            }}>
              <div style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'rgba(208, 82, 82, 0.1)',
                color: '#D05252',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 4
              }}>
                <AlertCircle size={28} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{
                  fontFamily: mono,
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#D05252',
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em'
                }}>Destructive Action</span>
                <h2 style={{
                  fontFamily: serif,
                  fontSize: 28,
                  fontWeight: 400,
                  color: '#1A1A17',
                  margin: 0,
                  lineHeight: 1.1
                }}>{title}</h2>
              </div>

              <p style={{
                fontFamily: sans,
                fontSize: 15,
                lineHeight: 1.5,
                color: '#5A5A54',
                margin: 0,
                maxWidth: 320
              }}>
                {description}
              </p>

              {/* Password Field */}
              {requirePassword && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ width: '100%', marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div style={{ position: 'relative' }}>
                    <div style={{
                      position: 'absolute',
                      left: 14,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: isWrong ? '#D05252' : Token.muted,
                      transition: 'color 0.2s'
                    }}>
                      <Lock size={14} />
                    </div>
                    <input
                      ref={inputRef}
                      type="password"
                      placeholder="Enter admin password"
                      className={isWrong ? 'input-error-shake' : ''}
                      value={password}
                      onKeyDown={handleKeyDown}
                      disabled={busy}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (isWrong) setIsWrong(false);
                      }}
                      style={{
                        width: '100%',
                        height: 48,
                        padding: '0 16px 0 40px',
                        borderRadius: 12,
                        border: `1.5px solid ${isWrong ? '#D05252' : 'rgba(0,0,0,0.08)'}`,
                        background: isWrong ? 'rgba(208, 82, 82, 0.05)' : 'rgba(0,0,0,0.02)',
                        fontFamily: sans,
                        fontSize: 14,
                        outline: 'none',
                        transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                        boxShadow: isWrong ? '0 0 0 4px rgba(208, 82, 82, 0.1)' : 'none',
                      }}
                    />
                  </div>
                  {isWrong && (
                    <motion.span
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      style={{
                        fontFamily: mono,
                        fontSize: 10,
                        fontWeight: 700,
                        color: '#D05252',
                        textTransform: 'uppercase',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      <ShieldAlert size={12} /> Access Denied
                    </motion.span>
                  )}
                </motion.div>
              )}
            </div>

            {/* Actions */}
            <div style={{
              padding: '24px 32px 32px',
              background: 'rgba(26, 21, 18, 0.02)',
              borderTop: '1px solid rgba(0,0,0,0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12
            }}>
              <ReturnButton
                label="Cancel"
                onClick={onClose}
                disabled={busy}
                style={{ flex: 1, height: 48 }}
              />
              <TrashShakeButton
                label={busy ? (verifying ? "Verifying…" : "Deleting…") : confirmLabel}
                onClick={handleConfirm}
                disabled={busy || (requirePassword && !password)}
                style={{
                  flex: 1.2,
                  height: 48,
                  opacity: (busy || (requirePassword && !password)) ? 0.5 : 1,
                }}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// ── Stylesheet ─────────────────────────────────────────────────────────────
const STYLE_ID = 'delete-confirm-shake';
const CSS = `
  @keyframes input-shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-4px); }
    40% { transform: translateX(4px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }
  .input-error-shake {
    animation: input-shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
  }
`;
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export default DeleteConfirmDialog;

import { useEffect } from 'react';
import { AlertTriangleIcon, CheckIcon, XIcon } from './Icons.jsx';

/**
 * Reusable accessible confirmation modal for destructive or sensitive actions.
 */
export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'success' | 'primary'
  loading = false,
  onConfirm,
  onCancel
}) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const variantMap = {
    danger: {
      iconBg: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
      button: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white',
      icon: <AlertTriangleIcon className="w-5 h-5" />
    },
    success: {
      iconBg: 'bg-[#ECFDF5] text-[#0F9F79] border-[#A7F3D0]',
      button: 'bg-[#0F9F79] hover:bg-[#0B8565] text-white',
      icon: <CheckIcon className="w-5 h-5" />
    },
    primary: {
      iconBg: 'bg-[#EAF2FF] text-[#2563EB] border-[#BFDBFE]',
      button: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
      icon: <AlertTriangleIcon className="w-5 h-5" />
    }
  };

  const styles = variantMap[variant] || variantMap.danger;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => !loading && onCancel()}
    >
      <div
        className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-2xl shadow-slate-900/10 dt-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${styles.iconBg}`}>
              {styles.icon}
            </div>
            <div>
              <h3 id="confirm-modal-title" className="text-base font-bold text-[#172033]">
                {title}
              </h3>
              <p className="text-sm text-[#64748B] mt-1 leading-relaxed">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition shrink-0"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[#172033] bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] transition disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm disabled:opacity-50 ${styles.button}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

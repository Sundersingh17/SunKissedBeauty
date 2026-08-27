'use client';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(43,29,24,0.55)', zIndex: 400,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        animation: 'fadeIn .2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--ivory)', borderRadius: 20, padding: 32, maxWidth: 380, width: '100%',
          boxShadow: 'var(--shadow)', animation: 'scaleIn .2s ease',
        }}
      >
        <h3 style={{ fontSize: 20, marginBottom: 12 }}>{title}</h3>
        <p style={{ fontSize: 14, color: 'var(--espresso-soft)', marginBottom: 28 }}>{message}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button onClick={onCancel} className="btn-back" style={{ cursor: 'pointer' }}>Cancel</button>
          <button
            onClick={onConfirm}
            className="btn-next"
            style={danger ? { background: 'var(--plum)' } : undefined}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

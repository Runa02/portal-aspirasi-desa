import { HelpCircle } from "lucide-react";

export default function ConfirmModal({
  open,
  title = "Apakah Anda yakin ingin melanjutkan?",
  message,
  confirmText = "Konfirmasi",
  cancelText = "Batal",
  loading = false,
  onCancel,
  onConfirm,
}) {
  if (!open) return null;

  return (
    <div className="register-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section className="register-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
        <HelpCircle className="register-confirm-icon" size={50} aria-hidden="true" />
        <h2 id="confirm-modal-title">{title}</h2>
        {message && <p>{message}</p>}
        <div className="register-confirm-actions">
          <button type="button" className="register-confirm-cancel" onClick={onCancel}>{cancelText}</button>
          <button type="button" className="register-confirm-submit" onClick={onConfirm} disabled={loading}>{loading ? "Memproses..." : confirmText}</button>
        </div>
      </section>
    </div>
  );
}

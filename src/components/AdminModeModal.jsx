import { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

export function AdminModeModal({ open, onClose, onConfirm }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onConfirm(pin);
      setPin('');
      onClose();
    } catch (err) {
      setError(err.message || 'Password mode Admin salah');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close icon-btn" onClick={onClose}>
          <X />
        </button>
        <div className="modal-icon">
          <ShieldCheck size={22} />
        </div>
        <div className="eyebrow muted">AKSES ADMINISTRATOR</div>
        <h2>Ubah ke mode Admin</h2>
        <p className="subtle">Masukkan password mode Admin untuk membuka import EXPORT DATA 2 dan pengaturan admin.</p>

        <form onSubmit={submit} style={{ marginTop: 16 }}>
          <div className="input-icon">
            <Lock size={17} />
            <input
              autoFocus
              required
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan password Admin"
            />
          </div>
          {error && (
            <div className="dup-warn" style={{ marginTop: 10 }}>
              {error}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="outline-btn" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Memeriksa...' : 'Aktifkan mode Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

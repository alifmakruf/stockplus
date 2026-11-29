import { useState } from 'react';
import { ChevronRight, KeyRound, Lock, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { API_CONFIG, SHIFTS } from '../config/appConfig';
import { apiFetch, setAuthToken } from '../utils/api';
import { detectShift } from '../utils/format';

export function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('rina');
  const [authMode, setAuthMode] = useState('password');
  const [secret, setSecret] = useState('');
  const [shift, setShift] = useState(() => (detectShift(SHIFTS) === 'pagi' ? 'Pagi' : 'Siang'));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = async (e) => {
    e.preventDefault();
    setError('');

    if (!API_CONFIG.enabled) {
      onLogin({ name: username.trim() || 'Pengguna', username, role: 'Admin', shift });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        username: username.trim(),
        shift,
        ...(authMode === 'passkey' ? { passkey: secret } : { password: secret }),
      };
      const res = await apiFetch('/login', { method: 'POST', body: payload, token: '' });
      setAuthToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setError(err.message || 'Gagal masuk ke server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-shell">
      <div className="login-art">
        <div className="brand">
          <span className="brand-mark">
            S<span>+</span>
          </span>
          <span>
            STOCK<span className="brand-light">PLUS</span>
          </span>
        </div>
        <div className="art-copy">
          <div className="eyebrow">
            <Sparkles size={14} /> INVENTORY, REIMAGINED
          </div>
          <h1>
            Semua stok,
            <br />
            <em>satu kendali.</em>
          </h1>
          <p>Ruang kerja inventaris yang rapi untuk tim yang bergerak cepat.</p>
          <div className="art-stats">
            <div>
              <b>01</b>
              <span>Terorganisir</span>
            </div>
            <div>
              <b>02</b>
              <span>Terukur</span>
            </div>
            <div>
              <b>03</b>
              <span>Terhubung</span>
            </div>
          </div>
        </div>
        <div className="art-footer">
          STOCK PLUS WORKSPACE <span>© 2026</span>
        </div>
      </div>

      <div className="login-panel">
        <form className="login-form" onSubmit={login}>
          <div className="mobile-brand">
            <span className="brand-mark">
              S<span>+</span>
            </span>{' '}
            STOCK PLUS
          </div>
          <div className="eyebrow muted">SELAMAT DATANG KEMBALI</div>
          <h2>Masuk ke workspace</h2>
          <p className="subtle">Gunakan akun terdaftar untuk membuka dashboard inventaris.</p>

          <label>Username</label>
          <div className="input-icon">
            <UserRound size={17} />
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: rina atau admin"
              autoComplete="username"
            />
          </div>

          <label>Metode masuk</label>
          <div className="role-switch">
            <button
              type="button"
              className={authMode === 'password' ? 'selected' : ''}
              onClick={() => {
                setAuthMode('password');
                setSecret('');
              }}
            >
              <Lock size={16} /> Password
            </button>
            <button
              type="button"
              className={authMode === 'passkey' ? 'selected' : ''}
              onClick={() => {
                setAuthMode('passkey');
                setSecret('');
              }}
            >
              <KeyRound size={16} /> Passkey
            </button>
          </div>

          <label>{authMode === 'passkey' ? 'Passkey' : 'Password'}</label>
          <div className="input-icon">
            {authMode === 'passkey' ? <KeyRound size={17} /> : <Lock size={17} />}
            <input
              required
              type="password"
              inputMode={authMode === 'passkey' ? 'numeric' : 'text'}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={authMode === 'passkey' ? 'Masukkan passkey' : 'Masukkan password'}
              autoComplete="current-password"
            />
          </div>

          <label>Shift kerja</label>
          <div className="role-switch">
            <button
              type="button"
              className={shift === 'Pagi' ? 'selected' : ''}
              onClick={() => setShift('Pagi')}
            >
              Shift pagi
            </button>
            <button
              type="button"
              className={shift === 'Siang' ? 'selected' : ''}
              onClick={() => setShift('Siang')}
            >
              Shift siang
            </button>
          </div>

          {error && (
            <div className="dup-warn" style={{ marginTop: 10 }}>
              {error}
            </div>
          )}

          <button className="primary-btn login-btn" disabled={loading}>
            {loading ? 'Memeriksa...' : 'Masuk ke Stock Plus'} <ChevronRight size={18} />
          </button>
          <div className="login-note">
            <ShieldCheck size={15} /> Shift otomatis terdeteksi sesuai jam kerja
          </div>
        </form>
      </div>
    </main>
  );
}

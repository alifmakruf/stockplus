import { useEffect, useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { apiFetch } from '../utils/api';

const EMPTY_FORM = {
  name: '',
  username: '',
  password: '',
  passkey: '',
  role: 'Karyawan',
  shift: 'Pagi',
};

export function UsersPage({ currentUser, notify }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | 'new' | user object
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/users');
      setUsers(res.users || []);
    } catch (err) {
      notify(`Gagal memuat user: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openNew = () => {
    setForm(EMPTY_FORM);
    setEditing('new');
  };

  const openEdit = (u) => {
    setForm({
      name: u.name,
      username: u.username,
      password: '',
      passkey: '',
      role: u.role,
      shift: u.shift,
    });
    setEditing(u);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing === 'new') {
        const res = await apiFetch('/users', { method: 'POST', body: form });
        setUsers((old) => [...old, res.user]);
        notify(`User ${res.user.username} ditambahkan`);
      } else {
        const res = await apiFetch(`/users/${editing.id}`, { method: 'PUT', body: form });
        setUsers((old) => old.map((u) => (u.id === editing.id ? res.user : u)));
        notify(`User ${res.user.username} diperbarui`);
      }
      setEditing(null);
    } catch (err) {
      notify(err.message || 'Gagal menyimpan user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Hapus user "${u.name}" (${u.username})?`)) return;
    try {
      await apiFetch(`/users/${u.id}`, { method: 'DELETE' });
      setUsers((old) => old.filter((x) => x.id !== u.id));
      notify(`User ${u.username} dihapus`);
    } catch (err) {
      notify(err.message || 'Gagal menghapus user');
    }
  };

  return (
    <section className="panel page-panel">
      <div className="toolbar">
        <div>
          <h3>Kelola pengguna</h3>
          <p className="subtle">Tambah, ubah role/password/passkey, atau hapus akun pengguna</p>
        </div>
        <button type="button" className="primary-btn" onClick={openNew}>
          <Plus size={16} /> Tambah user
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>NAMA</th>
              <th>USERNAME</th>
              <th>ROLE</th>
              <th>SHIFT</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><b>{u.name}</b></td>
                <td className="mono">{u.username}</td>
                <td>
                  <span className="category-tag">{u.role}</span>
                </td>
                <td>{u.shift}</td>
                <td>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="small-action"
                      title="Edit user"
                      onClick={() => openEdit(u)}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="small-action danger-icon"
                      title="Hapus user"
                      disabled={u.username === currentUser?.username}
                      onClick={() => handleDelete(u)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !users.length && <div className="empty-state">Belum ada user.</div>}
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close icon-btn" onClick={() => setEditing(null)}>
              <X />
            </button>
            <div className="modal-icon">
              {editing === 'new' ? <Users size={22} /> : <ShieldCheck size={22} />}
            </div>
            <div className="eyebrow muted">SUPERADMIN · USER MANAGEMENT</div>
            <h2>{editing === 'new' ? 'Tambah user baru' : `Edit user: ${editing.username}`}</h2>

            <form onSubmit={handleSubmit} style={{ marginTop: 14 }}>
              <div className="form-grid">
                <div className="field">
                  <label>Nama lengkap *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Budi"
                  />
                </div>
                <div className="field">
                  <label>Username *</label>
                  <input
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                    placeholder="Contoh: budi"
                  />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="Karyawan">Karyawan</option>
                    <option value="Admin">Admin</option>
                    <option value="Superadmin">Superadmin</option>
                  </select>
                </div>
                <div className="field">
                  <label>Shift default</label>
                  <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                    <option value="Pagi">Pagi</option>
                    <option value="Siang">Siang</option>
                  </select>
                </div>
                <div className="field">
                  <label>{editing === 'new' ? 'Password *' : 'Password baru (opsional)'}</label>
                  <input
                    type="password"
                    required={editing === 'new'}
                    minLength={4}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editing === 'new' ? 'Minimal 4 karakter' : 'Kosongkan jika tetap'}
                  />
                </div>
                <div className="field">
                  <label>Passkey (opsional)</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    minLength={4}
                    value={form.passkey}
                    onChange={(e) => setForm({ ...form, passkey: e.target.value })}
                    placeholder="PIN cepat, misal 1234"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setEditing(null)}>
                  Batal
                </button>
                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan user'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

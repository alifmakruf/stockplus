import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Bell,
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  Settings2,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { API_CONFIG, DEFAULT_SETTINGS, IMPORT_STALE_HOURS, IPOS_DEFAULTS, STORAGE_KEYS } from './config/appConfig';
import { EMPTY_DRAFT_FORM, INITIAL_HISTORY, SEED_ITEMS } from './data/seedData';
import { apiFetch, getAuthToken, setAuthToken } from './utils/api';
import { dateLabel, hoursSince, loadStorage, saveStorage } from './utils/format';
import { downloadIposExcel, mergeIposItems, readIposFile } from './utils/iposExcel';
import { AdminModeModal } from './components/AdminModeModal';
import { PrintBarcodeModal } from './components/BarcodeLabel';
import { ExcelPreviewModal } from './components/ExcelPreviewModal';
import { ImportPreviewModal } from './components/ImportPreviewModal';
import { AdminPage } from './pages/AdminPage';
import { BatchPage } from './pages/BatchPage';
import { HistoryPage } from './pages/HistoryPage';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';
import { NewItemPage } from './pages/NewItemPage';
import { OverviewPage } from './pages/OverviewPage';
import { TransferPage } from './pages/TransferPage';
import { UsersPage } from './pages/UsersPage';

function App() {
  const [user, setUser] = useState(() => loadStorage(STORAGE_KEYS.user, null));
  const [items, setItems] = useState(() => loadStorage(STORAGE_KEYS.items, SEED_ITEMS));
  const [history, setHistory] = useState(() => loadStorage(STORAGE_KEYS.history, INITIAL_HISTORY));
  const [batch, setBatch] = useState(() => loadStorage(STORAGE_KEYS.batch, []));
  const [form, setForm] = useState(() => loadStorage(STORAGE_KEYS.draftForm, EMPTY_DRAFT_FORM));
  const [settings, setSettings] = useState(() =>
    loadStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [dark, setDark] = useState(() => loadStorage(STORAGE_KEYS.dark, false));

  const [page, setPage] = useState('overview');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Semua');
  const [modal, setModal] = useState('');
  const [toast, setToast] = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [excelPreviewOpen, setExcelPreviewOpen] = useState(false);
  const [printBatch, setPrintBatch] = useState(null);
  const [adminModeOpen, setAdminModeOpen] = useState(false);
  const [busyText, setBusyText] = useState('');
  const [showOverlay, setShowOverlay] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => saveStorage(STORAGE_KEYS.items, items), [items]);
  useEffect(() => saveStorage(STORAGE_KEYS.history, history), [history]);
  useEffect(() => saveStorage(STORAGE_KEYS.batch, batch), [batch]);
  useEffect(() => saveStorage(STORAGE_KEYS.draftForm, form), [form]);
  useEffect(() => saveStorage(STORAGE_KEYS.settings, settings), [settings]);
  useEffect(() => saveStorage(STORAGE_KEYS.dark, dark), [dark]);
  useEffect(() => {
    if (user) saveStorage(STORAGE_KEYS.user, user);
    else localStorage.removeItem(STORAGE_KEYS.user);
  }, [user]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const isSuperadmin = user?.role === 'Superadmin';
  const isAdmin = user?.role === 'Admin' || isSuperadmin;

  const syncFromBackend = async () => {
    if (!API_CONFIG.enabled || !getAuthToken()) return;
    try {
      const data = await apiFetch('/bootstrap');
      if (Array.isArray(data.items)) setItems(data.items);
      if (Array.isArray(data.history)) setHistory(data.history);
      if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
    } catch (err) {
      if (err.message === 'Unauthenticated.' || err.message === 'Invalid token.') {
        setAuthToken('');
        setUser(null);
      }
    }
  };

  useEffect(() => {
    if (user) syncFromBackend();
  }, [user?.username]);
  const isImportStale = useMemo(
    () => hoursSince(settings.lastImportAt) >= IMPORT_STALE_HOURS,
    [settings.lastImportAt]
  );

  const notify = (msg) => setToast(msg);

  const withBusy = async (label, fn) => {
    setBusyText(label);
    const timer = setTimeout(() => setShowOverlay(true), API_CONFIG.loadingOverlayDelayMs ?? 150);
    try {
      return await fn();
    } finally {
      clearTimeout(timer);
      setShowOverlay(false);
      setBusyText('');
    }
  };
  const go = (p) => {
    setPage(p);
    setMobileNav(false);
    setQuery('');
  };

  const addToBatch = (item, qty = 1, isNew = false) => {
    setBatch((old) => {
      const found = old.find((x) => x.code === item.code);
      return found
        ? old.map((x) => (x.code === item.code ? { ...x, qty: x.qty + qty } : x))
        : [...old, { ...item, qty, isNew }];
    });
    notify('Barang ditambahkan ke batch');
  };

  const updateBatchQty = (code, delta) => {
    setBatch((old) =>
      old.map((x) => (x.code === code ? { ...x, qty: Math.max(1, x.qty + delta) } : x))
    );
  };

  const removeBatchItem = (code) => {
    setBatch((old) => old.filter((x) => x.code !== code));
  };

  const saveNew = async (e, generatedCode) => {
    e.preventDefault();
    if (!form.name.trim()) return notify('Nama barang wajib diisi');
    const item = {
      code: generatedCode,
      name: form.name.trim().toUpperCase(),
      type: form.type,
      group: form.group,
      cost: +form.cost || 0,
      price: +form.price || 0,
      stock: 0,
      brand: form.brand,
    };
    await withBusy('Menyimpan barang baru...', async () => {
      if (API_CONFIG.enabled && getAuthToken()) {
        try {
          await apiFetch('/items', { method: 'POST', body: item });
        } catch (err) {
          return notify(`Gagal menyimpan ke server: ${err.message}`);
        }
      }
      setItems((old) => [...old, item]);
      addToBatch(item, +form.qty || 1, true);
      setForm(EMPTY_DRAFT_FORM);
      go('batch');
    });
  };

  const recordHistory = async (entry) => {
    let saved = { id: Date.now(), ...entry };
    if (API_CONFIG.enabled && getAuthToken()) {
      try {
        saved = await apiFetch('/history', { method: 'POST', body: entry });
      } catch (err) {
        notify(`Riwayat disimpan lokal (${err.message})`);
      }
    }
    setHistory((old) => [saved, ...old]);
  };

  const submitBatch = async () => {
    if (!batch.length) return;
    await withBusy('Mengirim batch ke riwayat...', async () => {
      const entry = {
        type: 'Barang Baru',
        by: user.name,
        shift: user.shift,
        date: dateLabel(),
        status: 'Terkirim',
        rows: batch.map((x) => ({
          code: x.code,
          name: x.name,
          type: x.type || x.group,
          brand: x.brand || 'NO MERK',
          cost: x.cost || 0,
          price: x.price || 0,
          qty: x.qty,
        })),
      };
      await recordHistory(entry);
      setBatch([]);
      notify('Batch tersimpan di riwayat');
    });
  };

  const handleExportBatchIpos = async (targetItems = batch) => {
    const newItemsOnly = targetItems.filter((x) => x.isNew !== false);
    if (!newItemsOnly.length) return notify('Tidak ada barang baru untuk di-export');
    await withBusy('Menyiapkan file Excel iPOS...', async () => {
      const filename = await downloadIposExcel(newItemsOnly, user.shift, IPOS_DEFAULTS);
      if (API_CONFIG.enabled && getAuthToken()) {
        apiFetch('/exports', {
          method: 'POST',
          body: { filename, shift: user.shift, rows: newItemsOnly },
        }).catch(() => {});
      }
      if (settings.driveFolderUrl) {
        window.open(settings.driveFolderUrl, '_blank', 'noopener,noreferrer');
      }
      notify(`File ${filename} (DATA ITEM 1 HARGA) berhasil diexport`);
    });
  };

  const handleParseImport = async (file) => {
    if (!file) return;
    if (!isAdmin) return notify('Hanya Admin yang dapat meng-import EXPORT DATA 2');
    await withBusy('Membaca file EXPORT DATA 2...', async () => {
      try {
        const parsed = await readIposFile(file);
        if (!parsed.length) return notify('Tidak menemukan data dengan kolom KODEITEM');
        const { addedCount, updatedCount } = mergeIposItems(items, parsed);
        setImportPreview({
          rows: parsed,
          addedCount,
          updatedCount,
          filename: file.name,
        });
      } catch (err) {
        notify(err.message || 'File EXPORT DATA 2 tidak dapat dibaca');
      }
    });
  };

  const commitImport = async () => {
    if (!importPreview) return;
    await withBusy('Mengimport data barang ke database...', async () => {
      if (API_CONFIG.enabled && getAuthToken()) {
        try {
          const res = await apiFetch('/items/import', {
            method: 'POST',
            timeoutMs: API_CONFIG.importTimeoutMs,
            body: { filename: importPreview.filename, rows: importPreview.rows },
          });
          if (res.settings) setSettings((prev) => ({ ...prev, ...res.settings }));
        } catch (err) {
          return notify(`Gagal import ke server: ${err.message}`);
        }
      }
      const { merged } = mergeIposItems(items, importPreview.rows);
      setItems(merged);
      setSettings((prev) => ({
        ...prev,
        lastImportAt: new Date().toISOString(),
        lastImportFilename: importPreview.filename,
        lastImportCount: importPreview.rows.length,
      }));
      notify(`${importPreview.rows.length.toLocaleString('id-ID')} baris berhasil diproses`);
      setImportPreview(null);
      setModal('');
    });
  };

  const markImported = async (id) => {
    if (API_CONFIG.enabled && getAuthToken()) {
      try {
        await apiFetch(`/history/${id}/imported`, { method: 'PATCH' });
      } catch (err) {
        return notify(`Gagal update status: ${err.message}`);
      }
    }
    setHistory((old) =>
      old.map((h) => (h.id === id ? { ...h, status: 'Sudah di-import' } : h))
    );
    notify('Status diperbarui');
  };

  const switchRoleMode = async (role, pin = '') => {
    if (API_CONFIG.enabled && getAuthToken()) {
      const res = await apiFetch('/role-mode', { method: 'POST', body: { role, pin } });
      setUser(res.user);
    } else {
      if (role === 'Admin' && pin !== '1111') {
        throw new Error('Password mode Admin salah.');
      }
      setUser((prev) => ({ ...prev, role }));
    }
    notify(`Mode diubah ke ${role}`);
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'WORKSPACE' },
    { id: 'inventory', label: 'Inventaris', icon: Package },
    { id: 'batch', label: 'Batch & barcode', icon: Boxes, badge: batch.length || null },
    { id: 'history', label: 'Riwayat aktivitas', icon: Clock3 },
    { id: 'transfer', label: 'Import & export', icon: FileSpreadsheet, group: 'TOOLS' },
    { id: 'admin', label: isAdmin ? 'Pengaturan admin' : 'Pengaturan', icon: Settings2, group: 'PENGATURAN' },
    ...(isSuperadmin ? [{ id: 'users', label: 'Kelola user', icon: Users }] : []),
  ];

  const pageTitle =
    {
      overview: 'Overview',
      inventory: 'Inventaris barang',
      batch: 'Batch & barcode',
      history: 'Riwayat aktivitas',
      transfer: 'Import & export',
      admin: 'Pengaturan admin',
      users: 'Kelola user',
      new: 'Tambah barang',
    }[page] || 'Stock Plus';

  if (!user) {
    return (
      <LoginPage
        onLogin={(u) => {
          setUser(u);
          go('overview');
        }}
      />
    );
  }

  return (
    <div className={`app-shell ${dark ? 'dark' : ''}`}>
      <aside className={`sidebar ${mobileNav ? 'mobile-open' : ''}`}>
        <div className="brand sidebar-brand">
          <span className="brand-mark">
            S<span>+</span>
          </span>
          <span>
            STOCK<span className="brand-light">PLUS</span>
            <small>INVENTORY WORKSPACE</small>
          </span>
          <button type="button" className="mobile-close icon-btn" onClick={() => setMobileNav(false)}>
            <X />
          </button>
        </div>

        <nav className="side-nav">
          {navItems.map((n) => (
            <div key={n.id}>
              {n.group && <div className="nav-group">{n.group}</div>}
              <button
                type="button"
                className={`nav-link ${page === n.id ? 'active' : ''}`}
                onClick={() => go(n.id)}
              >
                <n.icon size={18} />
                <span>{n.label}</span>
                {n.badge ? <b className="nav-badge">{n.badge}</b> : null}
              </button>
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div className="profile-meta">
              <b>{user.name}</b>
              <small>
                {user.role} · Shift {user.shift}
              </small>
            </div>
            <button
              type="button"
              className="icon-btn"
              title="Keluar"
              onClick={() => {
                if (API_CONFIG.enabled && getAuthToken()) {
                  apiFetch('/logout', { method: 'POST' }).catch(() => {});
                }
                setAuthToken('');
                setUser(null);
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {mobileNav && <div className="mobile-scrim" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button type="button" className="icon-btn mobile-menu" onClick={() => setMobileNav(true)}>
              <Menu />
            </button>
            <div className="breadcrumbs">
              Workspace <ChevronRight size={14} /> <b>{pageTitle}</b>
            </div>
          </div>
          <div className="top-actions">
            <div className="today-pill">
              <span className="live-dot" />
              {dateLabel()}
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setDark(!dark)}
              title="Ganti tema"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              className="icon-btn notification"
              onClick={() =>
                notify(
                  isImportStale
                    ? 'Database EXPORT DATA 2 belum di-update lebih dari 24 jam'
                    : 'Semua sistem sinkron'
                )
              }
            >
              <Bell size={18} />
              <i />
            </button>
            <div className="top-avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>

        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow muted">
                {page === 'overview' ? 'RINGKASAN TOKO' : `STOCK PLUS / ${page.toUpperCase()}`}
              </div>
              <h1>
                {pageTitle}
                <span className="heading-period">{page === 'overview' ? ' / Hari ini' : ''}</span>
              </h1>
              <p className="subtle">
                {page === 'overview'
                  ? 'Pantau kondisi inventaris dan aktivitas operasional toko.'
                  : page === 'inventory'
                    ? 'Kelola katalog, pantau stok, dan temukan barang dengan cepat.'
                    : page === 'transfer'
                      ? 'Import EXPORT DATA 2 dari iPOS dan export DATA ITEM 1 HARGA.'
                      : 'Kelola aktivitas inventaris dalam satu tempat.'}
              </p>
            </div>
            <div className="heading-actions">
              {page === 'overview' && (
                <button type="button" className="outline-btn" onClick={() => go('transfer')}>
                  <ArrowDownToLine size={16} /> Import / Export
                </button>
              )}
              <button type="button" className="primary-btn" onClick={() => go('new')}>
                <Plus size={17} /> Barang baru
              </button>
            </div>
          </div>

          {page === 'overview' && (
            <OverviewPage
              user={user}
              items={items}
              batch={batch}
              history={history}
              settings={settings}
              isImportStale={isImportStale}
              onNavigate={go}
              onSelectAllCategory={() => setCategory('Semua')}
            />
          )}

          {page === 'inventory' && (
            <InventoryPage
              items={items}
              query={query}
              setQuery={setQuery}
              category={category}
              setCategory={setCategory}
              isAdmin={isAdmin}
              onOpenTransfer={() => go('transfer')}
              onAddToBatch={(i) => addToBatch(i)}
            />
          )}

          {page === 'batch' && (
            <BatchPage
              batch={batch}
              busy={Boolean(busyText)}
              onUpdateQty={updateBatchQty}
              onRemove={removeBatchItem}
              onSubmitBatch={submitBatch}
              onExportIposExcel={() => handleExportBatchIpos(batch)}
              onPreviewExcel={() => setExcelPreviewOpen(true)}
              onPrintBarcodes={() => setPrintBatch(batch)}
              onGoNewItem={() => go('new')}
            />
          )}

          {page === 'new' && (
            <NewItemPage
              items={items}
              batch={batch}
              form={form}
              setForm={setForm}
              onSaveNew={saveNew}
              onCancel={() => go('inventory')}
            />
          )}

          {page === 'history' && (
            <HistoryPage
              history={history}
              isAdmin={isAdmin}
              modal={modal}
              setModal={setModal}
              onMarkImported={markImported}
              onDownloadHistoryExcel={(h) => handleExportBatchIpos(h.rows)}
              onPrintHistoryBarcodes={(rows) => setPrintBatch(rows)}
            />
          )}

          {page === 'transfer' && (
            <TransferPage
              items={items}
              batch={batch}
              isAdmin={isAdmin}
              busy={Boolean(busyText)}
              settings={settings}
              onParseImport={handleParseImport}
              onExportBatchExcel={() => handleExportBatchIpos(batch)}
              onRequestAdminMode={() => setAdminModeOpen(true)}
            />
          )}

          {page === 'admin' && (
            <AdminPage
              isAdmin={isAdmin}
              settings={settings}
              onRequestAdminMode={() => setAdminModeOpen(true)}
              onSwitchToKaryawan={() => switchRoleMode('Karyawan')}
              onSaveSettings={async (s) => {
                if (API_CONFIG.enabled && getAuthToken()) {
                  try {
                    const updated = await apiFetch('/settings', {
                      method: 'PUT',
                      body: { driveFolderUrl: s.driveFolderUrl },
                    });
                    setSettings((prev) => ({ ...prev, ...updated }));
                    return notify('Pengaturan disimpan');
                  } catch (err) {
                    return notify(`Gagal menyimpan pengaturan: ${err.message}`);
                  }
                }
                setSettings(s);
                notify('Pengaturan disimpan');
              }}
              onResetDemo={async () => {
                if (API_CONFIG.enabled && getAuthToken()) {
                  try {
                    const data = await apiFetch('/reset-demo', { method: 'POST' });
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.history)) setHistory(data.history);
                    if (data.settings) setSettings(data.settings);
                    setBatch([]);
                    setForm(EMPTY_DRAFT_FORM);
                    return notify('Data dikembalikan ke awal');
                  } catch (err) {
                    return notify(`Gagal reset data: ${err.message}`);
                  }
                }
                setItems(SEED_ITEMS);
                setHistory(INITIAL_HISTORY);
                setBatch([]);
                setForm(EMPTY_DRAFT_FORM);
                setSettings(DEFAULT_SETTINGS);
                notify('Data dikembalikan ke awal');
              }}
            />
          )}

          {page === 'users' && isSuperadmin && (
            <UsersPage currentUser={user} notify={notify} />
          )}
        </div>

        <footer className="app-footer">
          <span>© 2026 Stock Plus</span>
          <span>
            MADE FOR BETTER INVENTORY <span className="footer-star">✳</span>
          </span>
        </footer>
      </main>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}

      <ImportPreviewModal
        preview={importPreview}
        busy={Boolean(busyText)}
        onCancel={() => !busyText && setImportPreview(null)}
        onConfirm={commitImport}
      />

      {excelPreviewOpen && (
        <ExcelPreviewModal
          batch={batch.filter((b) => b.isNew !== false)}
          onClose={() => setExcelPreviewOpen(false)}
          onDownload={() => {
            setExcelPreviewOpen(false);
            handleExportBatchIpos(batch);
          }}
        />
      )}

      {printBatch && <PrintBarcodeModal batch={printBatch} onClose={() => setPrintBatch(null)} />}

      <AdminModeModal
        open={adminModeOpen}
        onClose={() => setAdminModeOpen(false)}
        onConfirm={(pin) => switchRoleMode('Admin', pin)}
      />

      {showOverlay && busyText && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <div className="loading-card">
            <Loader2 size={28} className="spin" />
            <b>{busyText}</b>
            <span>Mohon tunggu sebentar, jangan tutup halaman...</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

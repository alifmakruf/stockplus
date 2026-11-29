/**
 * Konfigurasi Parameter Aplikasi Stock Plus (Daizy Accessories / iPOS Companion)
 * Ubah nilai di bawah ini untuk menyesuaikan perilaku, batas, dan tampilan aplikasi.
 */

export const APP_META = {
  brandName: 'Stock Plus',
  storeName: 'Daizy Accessories',
  version: '2.0.0',
};

/**
 * Pengaturan jam shift kerja (format 24 jam).
 * Digunakan untuk deteksi shift otomatis saat login dan label export Excel.
 */
export const SHIFTS = {
  pagi: {
    id: 'pagi',
    label: 'Shift Pagi',
    startHour: 7,
    endHour: 14,
  },
  siang: {
    id: 'siang',
    label: 'Shift Siang',
    startHour: 14,
    endHour: 22,
  },
};

/**
 * Batas jam sebelum sistem menampilkan peringatan database iPOS perlu di-update (EXPORT DATA 2).
 */
export const IMPORT_STALE_HOURS = 24;

/**
 * Batas stok minimal untuk filter "Stok Menipis" di halaman Inventori.
 */
export const LOW_STOCK_THRESHOLD = 5;

/**
 * Jumlah item per halaman di tabel Inventori.
 * Menjaga performa tetap ringan di HP meskipun database iPOS berisi 3.000+ item.
 */
export const INVENTORY_PAGE_SIZE = 50; // items per page (adjustable for performance)
export const BP_SM = 760; // small breakpoint (mobile) – used for sidebar collapse, table wrap
export const BP_MD = 1100; // medium breakpoint – layout adjustments for tablets
export const BP_XS = 390; // extra‑small breakpoint – very small phones

/**
 * Maksimal jumlah item serupa yang ditampilkan pada peringatan duplikat nama.
 */
export const DUPLICATE_MAX_MATCHES = 5;

/**
 * Parameter harga jual semi-otomatis pada form Tambah Barang Baru.
 * - DEFAULT_MARKUP_PERCENT: persentase margin awal dari HPP (misal 40 = HPP + 40%)
 * - MARKUP_ROUND_STEP: kelipatan pembulatan harga jual otomatis (1 = rupiah terdekat, 100/500 = kelipatan Rp100/Rp500)
 */
export const DEFAULT_MARKUP_PERCENT = 40;
export const MARKUP_ROUND_STEP = 1;

/**
 * Parameter tampilan & cetak label barcode Code 128B.
 * - barWidth: ketebalan garis terkecil (px)
 * - barHeight: tinggi batang barcode (px)
 * - quietZone: ruang kosong kiri-kanan (modul)
 * - fontSize: ukuran teks di label (px)
 * - printColumns: jumlah kolom label per baris saat cetak PDF
 */
export const BARCODE_CONFIG = {
  barWidth: 1.6,
  barHeight: 46,
  quietZone: 8,
  fontSize: 11,
  printColumns: 3,
};

/**
 * Default template export iPOS (IMPORT_ITEM_V2.xls -> sheet "DATA ITEM 1 HARGA").
 * Jangan ubah tipeImport ('O') atau headerNotice kecuali format iPOS Anda berubah.
 */
export const IPOS_DEFAULTS = {
  sheetName: 'DATA ITEM 1 HARGA',
  tipeImport: 'O',
  headerNotice: 'Baris Ini Jangan dihapus dan jangan diganti',
  tipeItem: '1',
  satuan: 'PCS',
  gudangKantor: 'UTM',
  menggunakanSerial: 'N',
  konsinyasi: 'N',
  sistemHpp: 'FIFO',
};

/**
 * Pengaturan default yang dapat diubah oleh Admin di halaman Admin.
 */
export const DEFAULT_SETTINGS = {
  driveFolderUrl: '',
  apiEndpoint: '',
  lastImportAt: '',
  lastImportFilename: '',
  lastImportCount: 0,
};

export const STORAGE_KEYS = {
  user: 'sp-user',
  token: 'sp-token',
  items: 'sp-items',
  batch: 'sp-batch',
  draftForm: 'sp-draft-form',
  history: 'sp-history',
  audit: 'sp-audit',
  settings: 'sp-settings',
  dark: 'sp-dark',
};

/**
 * Parameter koneksi Backend Laravel API.
 * - baseUrl: URL dasar API (default '/api' memakai Vite proxy ke http://127.0.0.1:8000)
 * - timeoutMs: batas waktu request API normal (ms)
 * - importTimeoutMs: batas waktu khusus import massal EXPORT DATA 2 (ms)
 * - loadingOverlayDelayMs: jeda sebelum loading screen penuh muncul (ms, 0 = langsung tampil)
 * - enabled: ubah ke false jika ingin menjalankan frontend murni offline/localStorage
 */
export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_URL || '/api',
  timeoutMs: 15000,
  importTimeoutMs: 120000,
  loadingOverlayDelayMs: 150,
  enabled: true,
};

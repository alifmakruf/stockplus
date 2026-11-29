import { useMemo, useState } from 'react';
import { Printer, ScanBarcode, X } from 'lucide-react';
import { BARCODE_CONFIG } from '../config/appConfig';
import { encodeCode128B } from '../utils/barcode';
import { money } from '../utils/format';

// ─── Parameter cetak barcode ────────────────────────────────────────────────
// storeLabel      : teks nama toko di pojok kiri atas setiap label
// storeFontSizePx : ukuran font nama toko (px)
// baseLabelWidthMm: lebar dasar 1 label pada skala 100% (mm, ~58mm = 3 kolom di A4)
// labelPaddingPx  : jarak dalam setiap label (px)
// gridGapPx       : jarak antar label di grid (px)
// pageMarginMm    : margin halaman kertas (mm)
// labelBorderPx   : ketebalan border label (px, 0 = tanpa border)
// labelBorderColor: warna border label (misal '#e2e8f0')
// labelRadiusPx   : kelengkungan sudut label (px)
// fontFamily      : font yang dipakai di label cetak
const PRINT_OPTS = {
  storeLabel: 'Daizy',
  storeFontSizePx: 8,
  baseLabelWidthMm: 58,
  labelPaddingPx: 8,
  gridGapPx: 8,
  pageMarginMm: 8,
  labelBorderPx: 1,
  labelBorderColor: '#e2e8f0',
  labelRadiusPx: 6,
  fontFamily: "'DM Mono', monospace, sans-serif",
};

/** Konversi data bars Code128B ke string SVG path rect untuk print HTML */
function buildBarcodeSVG(encoded, barWidth, barHeight, quietZone) {
  const totalW = (encoded.totalWidth + quietZone * 2) * barWidth;
  let x = quietZone * barWidth;
  let rects = '';
  encoded.bars.forEach((units, idx) => {
    const w = units * barWidth;
    if (idx % 2 === 0) rects += `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="${barHeight}" fill="#111"/>`;
    x += w;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW.toFixed(2)} ${barHeight}" width="100%" height="${barHeight}" preserveAspectRatio="xMidYMid meet" style="display:block;max-width:100%"><rect x="0" y="0" width="${totalW.toFixed(2)}" height="${barHeight}" fill="#fff"/>${rects}</svg>`;
}

/** Escape karakter HTML agar nama/kode barang aman dirender di dokumen cetak */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Cetak barcode ke jendela popup baru — tidak tergantung modal/CSS print */
function printBarcodes(items, scale = 1) {
  const { barWidth, barHeight, quietZone, fontSize } = BARCODE_CONFIG;
  const {
    storeLabel, storeFontSizePx, baseLabelWidthMm,
    labelPaddingPx, gridGapPx, pageMarginMm, labelBorderPx, labelBorderColor, labelRadiusPx, fontFamily,
  } = PRINT_OPTS;

  const sBarHeight = Math.round(barHeight * scale);
  const sFontSize = Math.max(7, Math.round(fontSize * scale));
  const sStoreSize = Math.max(6, Math.round(storeFontSizePx * scale));
  const sNameSize = Math.max(8, Math.round(11 * scale));
  const sPad = Math.max(3, Math.round(labelPaddingPx * scale));
  const sWidthMm = (baseLabelWidthMm * scale).toFixed(1);

  const labelsHtml = items.map((item) => {
    const enc = encodeCode128B(item.code || '');
    const svg = buildBarcodeSVG(enc, barWidth, sBarHeight, quietZone);
    return `<div class="label">
      <div class="lstore">${escapeHtml(storeLabel)}</div>
      <div class="lname">${escapeHtml(item.name)}</div>
      ${svg}
      <div class="lmeta"><span>${escapeHtml(item.code)}</span><strong>${escapeHtml(money(item.price))}</strong></div>
    </div>`;
  }).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Cetak Barcode</title>
<style>
  @page { margin: ${pageMarginMm}mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: ${fontFamily}; background: #fff; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, ${sWidthMm}mm);
    gap: ${gridGapPx}px;
    align-content: start;
    align-items: start;
  }
  .label {
    padding: ${sPad}px;
    border: ${labelBorderPx}px solid ${labelBorderColor};
    border-radius: ${labelRadiusPx}px;
    background: #fff;
    break-inside: avoid;
    page-break-inside: avoid;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .lstore {
    font-size: ${sStoreSize}px;
    font-weight: 700;
    text-align: left;
    color: #555;
    line-height: 1;
  }
  .lname {
    font-size: ${sNameSize}px;
    font-weight: 700;
    text-align: center;
    word-break: break-word;
  }
  .lmeta {
    display: flex;
    justify-content: space-between;
    font-size: ${sFontSize}px;
  }
</style>
</head><body>
<div class="grid">${labelsHtml}</div>
<script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};<\/script>
</body></html>`;

  const pw = window.open('', '_blank', 'width=900,height=700');
  if (!pw) {
    alert('Popup diblokir browser. Izinkan popup untuk mencetak barcode.');
    return;
  }
  pw.document.write(html);
  pw.document.close();
}

// ─── Komponen label untuk preview di modal (bukan print) ────────────────────
export function BarcodeLabel({ item, compact = false, scale = 1 }) {
  const encoded = useMemo(() => encodeCode128B(item?.code || ''), [item?.code]);
  const barWidth = compact ? Math.max(1.2, BARCODE_CONFIG.barWidth * 0.85) : BARCODE_CONFIG.barWidth;
  const baseHeight = compact ? Math.round(BARCODE_CONFIG.barHeight * 0.78) : BARCODE_CONFIG.barHeight;
  const barHeight = Math.round(baseHeight * scale);
  const quiet = BARCODE_CONFIG.quietZone;
  const svgWidth = (encoded.totalWidth + quiet * 2) * barWidth;

  if (!item?.code) return null;

  let xCursor = quiet * barWidth;
  const rects = [];

  encoded.bars.forEach((units, idx) => {
    const w = units * barWidth;
    if (idx % 2 === 0) {
      rects.push(<rect key={idx} x={xCursor} y={0} width={w} height={barHeight} fill="#111111" />);
    }
    xCursor += w;
  });

  return (
    <div className={`barcode-label${compact ? ' is-compact' : ''}`}>
      <div style={{ width: '100%', fontSize: `${Math.max(6, Math.round(PRINT_OPTS.storeFontSizePx * scale))}px`, fontWeight: 700, textAlign: 'left', color: '#555', lineHeight: 1 }}>
        {PRINT_OPTS.storeLabel}
      </div>
      <div className="barcode-label-name" title={item.name} style={{ fontSize: `${Math.max(8, Math.round(11 * scale))}px` }}>
        {item.name}
      </div>
      <svg
        className="barcode-svg"
        viewBox={`0 0 ${svgWidth} ${barHeight}`}
        width="100%"
        height={barHeight}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`Barcode ${item.code}`}
      >
        <rect x="0" y="0" width={svgWidth} height={barHeight} fill="#ffffff" />
        {rects}
      </svg>
      <div className="barcode-label-meta" style={{ fontSize: `${Math.max(7, Math.round(BARCODE_CONFIG.fontSize * scale))}px` }}>
        <span>{item.code}</span>
        <strong>{money(item.price)}</strong>
      </div>
    </div>
  );
}

export function PrintBarcodeModal({ batch, onClose }) {
  const [byStockQty, setByStockQty] = useState(false);
  const [scalePct, setScalePct] = useState(100);

  if (!batch) return null;

  const scale = Math.max(0.5, Math.min(2, (Number(scalePct) || 100) / 100));
  const labelsToPrint = [];
  batch.forEach((item) => {
    const qty = Number(item.qty ?? item.stock ?? 1);
    const count = byStockQty ? Math.max(1, Math.min(qty, 100)) : 1;
    for (let i = 0; i < count; i += 1) {
      labelsToPrint.push({ ...item, _printKey: `${item.code}-${i}` });
    }
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close icon-btn no-print" onClick={onClose}>
          <X />
        </button>
        <div className="modal-icon no-print">
          <ScanBarcode size={22} />
        </div>
        <div className="eyebrow muted no-print">CETAK BARCODE</div>
        <h2 className="no-print">Label Code 128B ({labelsToPrint.length} label)</h2>
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 8, fontSize: '.88rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={byStockQty}
              onChange={(e) => setByStockQty(e.target.checked)}
            />
            Cetak sesuai jumlah qty per item (maks. 100/item)
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Ukuran (%):
            <input
              type="number"
              min={50}
              max={200}
              step={5}
              value={scalePct}
              onChange={(e) => setScalePct(e.target.value)}
              style={{ width: 68, padding: '4px 6px', borderRadius: 6, border: '1px solid var(--line)' }}
            />
          </label>
        </div>

        <div
          className="barcode-print-grid"
          style={{ '--print-cols': BARCODE_CONFIG.printColumns }}
        >
          {labelsToPrint.map((item) => (
            <BarcodeLabel key={item._printKey} item={item} compact scale={scale} />
          ))}
        </div>

        <div className="modal-actions no-print">
          <button type="button" className="outline-btn" onClick={onClose}>
            Tutup
          </button>
          <button
            type="button"
            className="primary-btn"
            onClick={() => printBarcodes(labelsToPrint, scale)}
          >
            <Printer size={16} /> Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </div>
  );
}

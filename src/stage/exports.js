/* Lukuluku Stage — export helpers: store-only zip, storyboard PDF. */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export async function toBytes(x) { if (typeof x === 'string') return new TextEncoder().encode(x); if (x instanceof Blob) return new Uint8Array(await x.arrayBuffer()); if (x instanceof HTMLCanvasElement) return toBytes(await canvasBlob(x)); return new Uint8Array(x); }
export const canvasBlob = (cv, type = 'image/png', q) => new Promise(r => cv.toBlob(r, type, q));

const _n = new Date(), DOS_T = (_n.getHours() << 11) | (_n.getMinutes() << 5) | (_n.getSeconds() >> 1), DOS_D = ((_n.getFullYear() - 1980) << 9) | ((_n.getMonth() + 1) << 5) | _n.getDate();
export async function zip(files) { // files: [{name, data}]
  const enc = new TextEncoder(); const parts = [], central = []; let off = 0;
  for (const f of files) {
    const data = await toBytes(f.data), name = enc.encode(f.name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, DOS_T, true); h.setUint16(12, DOS_D, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, DOS_T, true); c.setUint16(14, DOS_D, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length;
  }
  const cs = central.reduce((s, u) => s + u.length, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

let jsPDFp = null;
const addScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(); }; document.head.appendChild(s); });
export function loadJsPDF() { if (jsPDFp) return jsPDFp; // the app ships its own copy (works offline); the hosted page uses the CDN
  jsPDFp = (window.LUKULUKU_REPO ? addScript('./vendor/jspdf.umd.min.js') : Promise.reject()).catch(() => addScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'))
    .then(() => window.jspdf.jsPDF).catch(() => { jsPDFp = null; throw new Error('Could not load the PDF library'); }); return jsPDFp; }

/* panels: [{n, title, spec, note, prompt, img: dataURL, ar}] */
export async function storyboardPDF(title, panels) {
  const jsPDF = await loadJsPDF(); const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const PW = 297, PH = 210, M = 12, cols = 2, rows = 2, gw = (PW - M * 2 - 10) / cols, gh = (PH - M * 2 - 14 - 8) / rows;
  const header = (pg) => { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(13); pdf.setTextColor(20); pdf.text(title, M, M + 4); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8.5); pdf.setTextColor(110); pdf.text(`Lukuluku Stage storyboard · ${new Date().toLocaleDateString()} · page ${pg}`, PW - M, M + 4, { align: 'right' }); pdf.setDrawColor(200); pdf.line(M, M + 7, PW - M, M + 7); };
  let pg = 1; header(pg);
  panels.forEach((p, i) => {
    const k = i % (cols * rows); if (i && k === 0) { pdf.addPage(); header(++pg); }
    const cx = M + (k % cols) * (gw + 10), cy = M + 12 + Math.floor(k / cols) * (gh + 8);
    const imgH = Math.min(gh * .62, gw / Math.max(p.ar, 1.2)); const imgW = imgH * p.ar > gw ? gw : imgH * p.ar; const ih = imgW / p.ar;
    pdf.setFillColor(12, 12, 12); pdf.rect(cx, cy, gw, gh * .62, 'F');
    pdf.addImage(p.img, 'JPEG', cx + (gw - imgW) / 2, cy + (gh * .62 - ih) / 2, imgW, ih);
    let y = cy + gh * .62 + 5; pdf.setTextColor(20); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9.5); pdf.text(`${p.n}  ${p.title}`, cx, y);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(90); y += 4; pdf.text(pdf.splitTextToSize(p.spec, gw).slice(0, 1), cx, y);
    if (p.note) { y += 4; pdf.setTextColor(30); pdf.text(pdf.splitTextToSize(p.note, gw).slice(0, 2), cx, y); y += 4 * Math.min(2, pdf.splitTextToSize(p.note, gw).length) - 4; }
    y += 4; pdf.setFontSize(6.8); pdf.setTextColor(120); const pl = pdf.splitTextToSize(p.prompt, gw); const room = Math.max(1, Math.floor((cy + gh - y) / 2.8)); pdf.text(pl.slice(0, room).concat(pl.length > room ? ['…'] : []).slice(0, room), cx, y);
  });
  return pdf.output('blob');
}

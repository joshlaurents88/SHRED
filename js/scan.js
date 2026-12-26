// Barcode reading runs on the phone (zxing WebAssembly). No AI, no upload.
import { html, icon, sheet, $ } from './util.js';
let zx;
const load = () => zx ??= (async () => {
  const [{ readBarcodes, prepareZXingModule }, { default: b }] = await Promise.all([import('../vendor/zxing.js'), import('../vendor/zxing-wasm.js')]);
  const bin = Uint8Array.from(atob(b), c => c.charCodeAt(0));
  await prepareZXingModule({ overrides: { wasmBinary: bin.buffer }, fireImmediately: true });
  return readBarcodes;
})().catch(e => { zx = null; throw e; });
const OPT = { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 };

/** One canonical 13 digit form, so a UPC-A and its EAN-13 twin match. UPC-E is expanded first. */
export function normCode(s, format = '') {
  s = String(s).replace(/\D/g, '');
  if (/UPC-?E/i.test(format) && (s.length === 8 || s.length === 6)) {
    const d = s.length === 8 ? s.slice(1, 7) : s, l = d[5], n = s.length === 8 ? s[0] : '0', c = s.length === 8 ? s[7] : '';
    const body = '012'.includes(l) ? d.slice(0, 2) + l + '0000' + d.slice(2, 5) : l === '3' ? d.slice(0, 3) + '00000' + d.slice(3, 5) : l === '4' ? d.slice(0, 4) + '00000' + d[4] : d.slice(0, 5) + '0000' + l;
    s = n + body + c;
  }
  return s.length > 8 ? s.replace(/^0+/, '').padStart(13, '0') : s;
}

async function decode(src) {
  const out = await (await load())(src, OPT);
  const hit = out.find(r => r.text && r.isValid !== false);
  return hit && normCode(hit.text, hit.format);
}

/** Opens the scanner. Resolves with a code, or null when closed. */
export function scanBarcode() {
  return new Promise(resolve => {
    let stream, stop = false, found = null;
    const d = sheet('Scan a barcode', html`
      <div class="cam"><video playsinline muted autoplay></video><i></i><p id="cam-msg">Starting camera...</p></div>
      <label class="btn glass">${icon('camera')} Use a photo instead<input type="file" id="code-photo" accept="image/*" hidden></label>
      <form class="inline" id="code-form"><input id="code-typed" inputmode="numeric" placeholder="Or type the number" aria-label="Barcode number"><button class="btn">Look up</button></form>`,
      { onClose: () => { stop = true; stream?.getTracks().forEach(t => t.stop()); resolve(found); } });
    const msg = t => { const m = $('#cam-msg', d); if (m) m.textContent = t; };
    const done = c => { found = c; navigator.vibrate?.(30); d.close(); };
    $('#code-form', d).onsubmit = e => { e.preventDefault(); const c = normCode($('#code-typed', d).value); if (c.length >= 8) done(c); else msg('Barcodes have 8 to 13 digits.'); };
    $('#code-photo', d).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      msg('Reading photo...');
      try { const c = await decode(f); c ? done(c) : msg('No barcode found in that photo. Get closer and keep it flat.'); } catch { msg('Could not read that photo.'); }
    };
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
        if (stop) return stream.getTracks().forEach(t => t.stop());
        const v = $('video', d); v.srcObject = stream; await v.play();
        await load(); msg('Point at the barcode');
        const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
        while (!stop) {
          if (v.videoWidth) {
            const w = v.videoWidth, h = Math.round(v.videoHeight * .6);
            c.width = w; c.height = h; x.drawImage(v, 0, (v.videoHeight - h) / 2, w, h, 0, 0, w, h);
            const code = await decode(x.getImageData(0, 0, w, h)).catch(() => null);
            if (code && !stop) return done(code);
          }
          await new Promise(r => setTimeout(r, 120));
        }
      } catch (e) { msg('Camera is not available here. Take a photo or type the number.'); d.classList.add('nocam'); }
    })();
  });
}

const F = 'code,product_name,brands,serving_size,serving_quantity,nutriments';
const n = v => Number.isFinite(+v) ? +v : 0;
export function fromOFF(p, code) {
  const u = p.nutriments || {};
  const k = u['energy-kcal_100g'] ?? (u['energy_100g'] != null ? u['energy_100g'] / 4.184 : null);
  if (k == null && u.proteins_100g == null && u.carbohydrates_100g == null) return null;
  const c = normCode(code || p.code || '');
  return {
    id: 'c' + c, code: c, name: p.product_name || 'Unnamed product', brand: String(Array.isArray(p.brands) ? p.brands[0] || '' : p.brands || '').split(',')[0].trim(), src: 'off',
    per: { k: n(k), p: n(u.proteins_100g), c: n(u.carbohydrates_100g), f: n(u.fat_100g), fi: n(u.fiber_100g), su: n(u.sugars_100g), na: n(u.sodium_100g) * 1000 },
    serv: { g: n(p.serving_quantity) || 100, label: p.serving_quantity ? 'serving' : '100 g' },
  };
}
const OFF = 'https://world.openfoodfacts.org';
/** Open Food Facts lookup. Free, no key. Returns a food, or null if unknown. */
export async function lookup(code) {
  const r = await fetch(`${OFF}/api/v2/product/${code}.json?fields=${F}`, { signal: AbortSignal.timeout(12000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('lookup');
  const j = await r.json();
  return j.product ? fromOFF(j.product, code) : null;
}
export async function searchOnline(q) {
  const r = await fetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=${F}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('search');
  return ((await r.json()).products || []).map(p => fromOFF(p)).filter(f => f && f.per.k > 0);
}

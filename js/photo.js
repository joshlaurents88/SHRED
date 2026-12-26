// Your own food photos. Each is squared, shrunk to about 50 KB and kept with the rest of your log under ph-<id>.
import { html, icon, act, sheet, toast, uid, $ } from './util.js';
import { get, set, del, keys } from './store.js';

const SIDE = 440, MAX = 300;
export const isPhoto = n => /^ph-/.test(n || '') && /^data:image\//.test(get(n) || '');
export const myPhotos = () => keys('ph-').filter(isPhoto).sort().reverse();
export async function savePhoto(file) {
  if (myPhotos().length >= MAX) throw new Error(`You have ${MAX} photos. Delete one first.`);
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = Math.min(SIDE, s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.width); x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, c.width, c.width);
    let q = .82, d = c.toDataURL('image/jpeg', q); while (d.length > 62000 && q > .4) d = c.toDataURL('image/jpeg', q -= .1);
    const id = 'ph-' + uid(); set(id, d); return id;
  } catch { throw new Error('That photo could not be opened. Try a JPEG or a screenshot.'); }
  finally { URL.revokeObjectURL(url); }
}
/** Opens the phone's own photo menu (camera or library), then hands back the saved photo's id. */
export function takePhoto(fn) {
  $('#own-photo')?.remove(); const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'own-photo'; i.hidden = true;
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(i);
  i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; try { fn(await savePhoto(f)); } catch (e) { toast(e.message); } };
  i.click();
}
export function dropPhoto(id, done) { const v = get(id); del(id); done?.(); toast('Photo deleted', () => { set(id, v); done?.(); }); }

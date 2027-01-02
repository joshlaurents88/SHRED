// Data lives in memory and is written through to one place:
//   installed app -> IndexedDB on the phone (works offline)
//   opened inside Claude -> the page's private per-person database
//     Every change is also noted on the phone first and stays there until that database has it,
//     so losing signal or closing the page mid-workout loses nothing.
// Logs are sharded by month so each write stays small.
import { dkey, toast } from './util.js';

export const inClaude = !!window.claude?.use;
const mem = new Map(), dirty = new Set(), subs = new Set();
let idb, cloud, timer, flushing;
export let mode = 'local';

const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const openIdb = () => new Promise((ok, no) => {
  const r = indexedDB.open('health-dept', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, undefined))]);

// ---- notes kept on the phone while Claude's database has not confirmed a change ----
// j:<key> = {v, gone, t, base}: the change, and the version it was made on. c:<key> = {v, t}: the last confirmed copy.
const ver = new Map(), owed = new Map();
const kv = (fn, how = 'readwrite') => { try { return idb ? req(fn(idb.transaction('kv', how).objectStore('kv'))).then(x => x ?? true, () => false) : Promise.resolve(false); } catch { return Promise.resolve(false); } };
const owe = () => { document.documentElement.dataset.save = owed.size && (mode === 'held' || !navigator.onLine || late) ? 'held' : ''; };
let late = false;
function note(k) { const n = { v: mem.get(k), gone: !mem.has(k), t: Date.now(), base: owed.get(k)?.base ?? ver.get(k) ?? 0 }; owed.set(k, n); owe(); return n.saved = kv(s => s.put({ v: n.v, gone: n.gone, t: n.t, base: n.base }, 'j:' + k)); }
const settle = (k, n) => { if (owed.get(k) === n) { owed.delete(k); kv(s => s.delete('j:' + k)); } owe(); };
/** Two versions of one record, changed apart. Nothing either side added is dropped; the phone wins where both changed the same thing. */
export function blend(theirs, mine) {
  if (Array.isArray(theirs) && Array.isArray(mine)) { if (![...theirs, ...mine].every(x => x?.id)) return typeof mine[0] === 'string' ? [...new Set([...theirs, ...mine])] : mine; const ids = new Set(mine.map(x => x.id)); return [...theirs.filter(x => !ids.has(x.id)), ...mine]; }
  if (theirs && mine && typeof theirs === 'object' && typeof mine === 'object' && Object.keys({ ...theirs, ...mine }).every(k => /^\d{4}-\d\d-\d\d$/.test(k))) return { ...theirs, ...mine };
  return mine;
}
async function local() { try { idb = await wait(openIdb(), 3000); const s = idb.transaction('kv').objectStore('kv'), [k, v] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]); return k.map((x, i) => [String(x), v[i]]); } catch { idb = null; return []; } }
const mine = (all, p) => all.filter(([k]) => k.startsWith(p)).map(([k, v]) => [k.slice(2), v]);

export async function open() {
  let kept = []; if (inClaude) {
    kept = await local();
    try {
      const [db, user] = await wait(Promise.all([claude.use('db'), claude.use('user')]), 12000) || [];
      const id = await wait(Promise.resolve(user?.id()), 8000);
      if (db && id) {
        cloud = db.collection('data/users/' + id);
        await new Promise((ok, no) => {
          let first = true;
          const t = setTimeout(() => no(new Error('timeout')), 12000);
          cloud.onSnapshot(s => {
            if (first && s.metadata.fromCache) return;       // wait for the confirmed copy
            for (const c of s.docChanges()) if (!dirty.has(c.doc.id) && !c.doc.metadata.hasPendingWrites && c.type !== 'removed')
              try { const d = c.doc.data(), k = c.doc.id, v = JSON.parse(d.j); ver.set(k, d.t || 0); if (owed.has(k)) continue; mem.set(k, v); if (k !== 'apikey') kv(s => s.put({ v, t: d.t || 0 }, 'c:' + k)); } catch {}
            if (first) { first = false; clearTimeout(t); ok(); } else subs.forEach(f => f());
          }, e => { clearTimeout(t); first ? no(e) : toast('Sync stopped. Reopen the page to keep saving.'); });
        });
        mode = 'claude'; const who = kept.find(([k]) => k === 'who')?.[1];
        if (who && who !== id) { for (const [k] of kept) if (/^[jc]:/.test(k)) kv(s => s.delete(k)); } else for (const [k, n] of mine(kept, 'j:')) {   // changes that never arrived last time
          const clash = mem.has(k) && ver.get(k) > (n.base || 0); if (n.gone && clash) { kv(s => s.delete('j:' + k)); continue; }
          if (n.gone) mem.delete(k); else mem.set(k, clash ? k === 'active' && ver.get(k) > n.t ? mem.get(k) : blend(mem.get(k), n.v) : n.v); note(k); dirty.add(k);
        }
        kv(s => s.put(id, 'who')); if (dirty.size) flush(); return;
      }
    } catch (e) { console.warn('claude db unavailable', e); cloud = null; }
  }
  if (inClaude && idb && kept.some(([k]) => k === 'who')) {   // no connection: carry on from the copy on this phone
    mode = 'held'; for (const [k, c] of mine(kept, 'c:')) { mem.set(k, c.v); ver.set(k, c.t); }
    for (const [k, n] of mine(kept, 'j:')) { n.gone ? mem.delete(k) : mem.set(k, n.v); owed.set(k, n); } owe(); return;
  }
  try {
    idb ??= await openIdb();
    const s = idb.transaction('kv').objectStore('kv');
    const [k, v] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]);
    k.forEach((x, i) => /^([jc]:|who$)/.test(x) || mem.set(x, v[i]));
    navigator.storage?.persist?.();
  } catch (e) { console.warn(e); mode = 'memory'; }
}
export const onRemote = f => subs.add(f);

export const get = (k, d) => mem.has(k) ? mem.get(k) : d;
const later = k => { dirty.add(k); if (cloud || mode === 'held') note(k); clearTimeout(timer); timer = setTimeout(flush, cloud ? 900 : 60); };
export function set(k, v) { mem.set(k, v); later(k); }
/** Removes a key here and in storage. */
export function del(k) { mem.delete(k); later(k); }
export const keys = p => [...mem.keys()].filter(k => k.startsWith(p));
let told = false;
const slow = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('no answer')), 12000))]);
export async function flush() {
  if (mode === 'held') { dirty.clear(); return; }   // already noted on the phone
  if (flushing) return flushing;
  return flushing = (async () => {
    while (dirty.size) {
      const k = dirty.values().next().value; dirty.delete(k);
      const v = mem.get(k), gone = !mem.has(k), n = owed.get(k), t = Date.now();
      try {
        if (gone) { if (cloud) await slow(cloud.doc(k).delete()); else if (idb) await req(idb.transaction('kv', 'readwrite').objectStore('kv').delete(k)); }
        else if (cloud) await slow(cloud.doc(k).set({ j: JSON.stringify(v), t }));
        else if (idb) await req(idb.transaction('kv', 'readwrite').objectStore('kv').put(structuredClone(v), k));
        if (cloud) { ver.set(k, t); if (k !== 'apikey') kv(s => gone ? s.delete('c:' + k) : s.put({ v, t }, 'c:' + k)); late = false; if (n) settle(k, n); if (told && !owed.size) { told = false; toast('Back online. Everything is synced.'); } }
      } catch (e) {
        dirty.add(k); console.warn('save waits', e); const safe = cloud && n && await n.saved; late = true; owe();
        if (e.code === 'quota_exceeded') toast('Storage is full. Export a backup, then delete old data.');
        else if (!told) { told = !!cloud; if (!safe || document.getElementById('workout')?.hidden) toast(safe ? 'No signal. Saved on this phone, syncs when you are back.' : 'Not saved yet. Will retry.'); }
        clearTimeout(timer); timer = setTimeout(flush, 8000); break;
      }
    }
  })().finally(() => { flushing = null; });
}
addEventListener('online', () => { owe(); if (mode === 'held') toast('Back online. Reopen the page to sync.'); else flush(); });
addEventListener('offline', owe);
addEventListener('visibilitychange', () => document.hidden && flush());
addEventListener('pagehide', flush);

// Left over from older versions, which could hold an API key. Never exported or restored, and removed when the app opens.
const PRIVATE = new Set(['apikey', 'usage', 'ask']);
export const exportAll = () => JSON.stringify({ app: 'health-dept', v: 1, at: dkey(), data: Object.fromEntries([...mem].filter(([k]) => !PRIVATE.has(k))) });
export function importAll(text) {
  const o = JSON.parse(text);
  if (o.app !== 'health-dept' || typeof o.data !== 'object') throw new Error('That is not a Health Department backup.');
  for (const [k, v] of Object.entries(o.data)) if (!PRIVATE.has(k)) set(k, v);
}

// ---- typed accessors ----
const shard = (p, day) => `${p}-${day.slice(0, 7)}`;
/** Drinks per day from the National Academies: about 3 L for men and 2.2 L for women, in whole and half bottles. */
export const waterRec = () => get('body', {}).sex === 'f' ? 2250 : 3000;
export const settings = () => { const o = get('settings', {}); return { kcal: 2400, protein: 180, carbs: 250, fat: 75, water: waterRec(), sleep: 8, rest: 120, bottle: 500, cre: 5, sync: false, unit: 'lb', targetsSet: false, ...o, water: o.water || waterRec() }; };
export const saveSettings = o => set('settings', { ...get('settings', {}), ...o });

export const day = k => { const d = get(shard('log', k), {})[k]; return { items: d?.items || [], water: d?.water || 0, cre: d?.cre || 0 }; };
export const saveDay = (k, d) => set(shard('log', k), { ...get(shard('log', k), {}), [k]: d });

/** What is planned for a day. m: meal id or {out: brand} per slot. w: a split day id, 'rest', or nothing to follow the split. */
export const planDay = k => { const d = get(shard('plan', k), {})[k]; return { m: d?.m || {}, w: d?.w }; };
export const savePlan = (k, d) => set(shard('plan', k), { ...get(shard('plan', k), {}), [k]: d });

export const health = k => get('health-' + k.slice(0, 4), {})[k] || {};
export const saveHealth = (k, o) => { const s = 'health-' + k.slice(0, 4), all = get(s, {}); set(s, { ...all, [k]: { ...all[k], ...o } }); };
export function saveHealthBulk(map) {
  const by = {};
  for (const [k, o] of Object.entries(map)) (by[k.slice(0, 4)] ||= {})[k] = o;
  for (const y in by) { const all = { ...get('health-' + y, {}) }; for (const k in by[y]) all[k] = { ...all[k], ...by[y][k] }; set('health-' + y, all); }
}

let wcache;
/** Every finished workout, oldest first. */
export function workouts() {
  const keys = [...mem.keys()].filter(k => k.startsWith('lifts-')).sort();
  const sig = keys.map(k => mem.get(k));
  if (wcache && wcache.sig.length === sig.length && wcache.sig.every((s, i) => s === sig[i])) return wcache.list;
  const list = sig.flat().sort((a, b) => a.start - b.start);
  wcache = { sig, list };
  return list;
}
export const saveWorkout = w => { const k = shard('lifts', w.day); set(k, [...get(k, []).filter(x => x.id !== w.id), w]); };
export const deleteWorkout = w => { const k = shard('lifts', w.day); set(k, get(k, []).filter(x => x.id !== w.id)); };
export function saveWorkoutBulk(list) {
  const by = {};
  for (const w of list) (by[shard('lifts', w.day)] ||= []).push(w);
  for (const k in by) { const ids = new Set(by[k].map(w => w.id)); set(k, [...get(k, []).filter(w => !ids.has(w.id)), ...by[k]]); }
}

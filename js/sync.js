// Hands-off Apple Health and Oura numbers. An iPhone Shortcut drops them into a Google Calendar event;
// this page reads that calendar through the Claude connector each time it opens. Reads only, never writes.
import { html, icon, act, sheet, toast, $, dkey, addDays, dfmt } from './util.js';
import { get, set, health, saveHealthBulk, inClaude, settings, saveSettings } from './store.js';
import { parsePaste } from './body.js';
import { render } from './main.js';

const CAL = 'Google Calendar', NAME = 'Health Dept'; let busy;
const arr = v => Array.isArray(v) ? v : [];
/** Calendar events to { day: numbers }. Later events for a day win. */
export function readEvents(events) {
  const out = {}; for (const e of arr(events).filter(e => /^\s*health dept/i.test(e?.summary || '')).map(e => ({ d: String(e.description || '').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' '), k: String(e.start?.date || e.start?.dateTime || '').slice(0, 10), at: String(e.created || '') })).sort((a, b) => a.at < b.at ? -1 : 1)) if (/^\d{4}-\d\d-\d\d$/.test(e.k)) { const v = parsePaste(e.d); if (Object.keys(v).length) out[e.k] = { ...out[e.k], ...v }; }
  return out;
}
/** Returns how many days changed. Throws with a readable reason when asked for by hand. */
export async function pull(loud) {
  if (busy) return busy; return busy = (async () => {
    const mcp = inClaude && await claude.use('mcp'); if (!mcp) throw new Error('Calendar sync needs the Claude version of the app, with Google Calendar connected.');
    const call = async (tool, input) => { try { const v = (await mcp.callTool(CAL, tool, input)).payload; return (typeof v === 'string' ? JSON.parse(v) : v) || {}; } catch (e) { throw new Error(e?.code === 'server_not_connected' ? 'Google Calendar is not connected to Claude yet.' : 'Google Calendar did not answer. Allow access when Claude asks, then try again.'); } };
    let id = get('sync', {}).cal, token; if (!id) for (let i = 0; i < 4 && !id; i++) { const r = await call('list_calendars', { pageSize: 100, ...token && { pageToken: token } }); id = arr(r.calendars).find(c => /^\s*health dept/i.test(c?.summary || ''))?.id; token = r.nextPageToken; if (!token) break; }
    if (!id) throw new Error(`No calendar named ${NAME} yet. Step 1 makes it.`);
    const t = dkey(), found = readEvents((await call('list_events', { calendarId: id, startTime: addDays(t, -10) + 'T00:00:00', endTime: addDays(t, 1) + 'T00:00:00', pageSize: 250 })).events), fresh = Object.fromEntries(Object.entries(found).filter(([k, v]) => Object.entries(v).some(([f, x]) => health(k)[f] !== x)));
    if (Object.keys(fresh).length) saveHealthBulk(fresh); set('sync', { cal: id, at: Date.now(), last: Object.keys(found).sort().at(-1) || '' }); return { days: Object.keys(found).length, fresh: Object.keys(fresh).length };
  })().catch(e => { if (loud) throw e; console.info('sync:', e.message); return { days: 0, fresh: 0 }; }).finally(() => { busy = null; });
}
/** Quiet check on open. Off until you turn it on, and at most every ten minutes. */
export async function autoSync() { if (!inClaude || !settings().sync || Date.now() - (get('sync', {}).at || 0) < 6e5) return; if ((await pull()).fresh && !document.activeElement?.matches('input,textarea,select')) render(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoSync(); });

const LINES = 'steps: \nactive: \nsleep: \nrhr: \nhrv: \nweight: ';
export const syncNote = () => { const s = get('sync', {}); return settings().sync ? s.last ? `On. Latest numbers: ${dfmt(s.last, { month: 'short', day: 'numeric' })}` : 'On. Nothing has arrived yet' : 'Hands-off after a one-time setup'; };
act({
  sync: () => {
    if (!inClaude) return void sheet('Automatic sync', html`<p>Web apps on your Home Screen are not allowed to read Apple Health or Oura by themselves. In this version, use the one-tap Shortcut. The version inside Claude can sync on its own.</p><button class="btn" data-act="shortcut">Set up the one-tap Shortcut</button>`, { cls: 'small' });
    const d = sheet('Automatic sync', html`<p>Your iPhone puts the day's numbers in a private calendar, and this app picks them up every time it opens. You set it up once, in about 10 minutes.</p>
    <h3>1. Make a calendar</h3><p class="soft">In Google Calendar on a computer, add a new calendar named <b>${NAME}</b> and do not share it. On your iPhone, open Settings, Apps, Calendar, Calendar Accounts, and check that this Google account is on.</p>
    <h3>2. Let Oura feed Apple Health</h3><p class="soft">In the Oura app, open Settings and turn on Apple Health.</p>
    <h3>3. Build the Shortcut</h3><ol class="steps"><li>In Shortcuts, make a new one named ${NAME}.</li><li>Add <b>Find Health Samples</b> for Steps, start date is today, then <b>Calculate Statistics</b>, Sum. Do the same for Active Energy.</li><li>Add Sleep (value is Asleep, start date in the last 1 day), then the Sum of Duration.</li><li>Add Resting Heart Rate, Heart Rate Variability and Weight, newest first, limit 1.</li><li>Add <b>Text</b> with these lines and drop each result after its name. Leave out any you do not have.</li></ol><pre>${LINES}</pre><button class="btn glass" id="sy-cp">Copy the lines</button><ol class="steps" start="6"><li>Add <b>Add New Event</b>: title ${NAME}, today, all day, calendar ${NAME}, and put the Text in Notes.</li></ol>
    <h3>4. Make it run by itself</h3><p class="soft">In Shortcuts, open Automation, tap +, choose App, pick Oura, Is Opened, Run Immediately, then choose your Shortcut. It runs whenever you open Oura. Apple only lets it read Health while your phone is unlocked, so a timer in the middle of the night will not work.</p>
    <button class="btn" id="sy-go">${settings().sync ? 'Sync now' : 'Turn on and test'}</button>${settings().sync ? html`<button class="btn red" id="sy-off">Turn off</button>` : ''}<p class="soft tiny">${syncNote()}. Your health numbers will sit in that Google Calendar, so keep it private. Readiness is not in Apple Health, so use an Oura screenshot for that one. Menu names can differ a little between iOS versions.</p>`, { cls: 'tall' });
    $('#sy-cp', d).onclick = async () => { try { await navigator.clipboard.writeText(LINES); toast('Copied'); } catch { toast('Press and hold the lines to copy them'); } };
    $('#sy-go', d).onclick = async e => { const b = e.target; b.disabled = true; try { const r = await pull(true); saveSettings({ sync: true }); render(); toast(r.days ? `Sync is on. Read ${r.days} ${r.days > 1 ? 'days' : 'day'}.` : 'Sync is on. No numbers in the calendar yet.'); if (d.open) d.close(); } catch (x) { b.disabled = false; toast(x.message); } };
    if ($('#sy-off', d)) $('#sy-off', d).onclick = () => { saveSettings({ sync: false }); d.close(); render(); toast('Automatic sync is off'); };
  },
});

// AI runs only when the person taps a button. Two ways to reach Claude:
//   inside Claude -> the viewer's own Claude plan, no key
//   installed app -> the Anthropic API with the person's own key, kept on this device
import { get, set, settings, inClaude } from './store.js';
import { dkey } from './util.js';

// USD per million tokens (input, output), used only for the running cost shown in Settings.
export const MODELS = {
  'claude-opus-5-6': { name: 'Opus 5.6', note: 'Best at guessing portions', in: 4, out: 20 },
  'claude-sonnet-5-6': { name: 'Sonnet 5.6', note: 'About half the cost', in: 2, out: 10 },
  'claude-haiku-5-5': { name: 'Haiku 5.5', note: 'Cheapest, fine for labels', in: 0.1, out: 0.5 },
};
let sample;
export async function aiState() {
  if (inClaude) { sample ??= await claude.use('sample'); return sample ? 'claude' : 'none'; }
  return get('apikey') ? 'key' : 'nokey';
}

const N = { type: 'number' }, S = { type: 'string' }, B = { type: 'boolean' }, M = { type: ['number', 'null'] };
const obj = p => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false });
const TASKS = {
  label: {
    prompt: 'Transcribe this nutrition label. basis_g = grams (or ml) the numbers refer to: the serving weight, or 100 if the column is per 100 g. If the label gives no weight, basis_g = 0. Prefer the as-packaged column. sodium in mg (salt g x 400). Unreadable values = 0. readable=false if this is not a nutrition label.',
    schema: obj({ readable: B, name: S, serving_label: S, basis_g: N, kcal: N, protein: N, carbs: N, fat: N, fiber: N, sugar: N, sodium_mg: N }),
  },
  meal: {
    prompt: 'Estimate nutrition for this meal as eaten. Split into 1-8 components with realistic restaurant portions, counting cooking oil, sauces and dressings. If a chain or dish has published nutrition, use it. grams = edible weight. note = the biggest uncertainty in under 12 words.',
    schema: obj({ title: S, items: { type: 'array', items: obj({ name: S, grams: N, kcal: N, protein: N, carbs: N, fat: N }) }, kcal_low: N, kcal_high: N, note: S }),
  },
  oura: {
    prompt: 'Read the values shown in this health or sleep app screenshot. null for anything not shown. sleep_hours is total time asleep in decimal hours.',
    schema: obj({ readiness: M, sleep_score: M, activity_score: M, sleep_hours: M, hrv_ms: M, resting_hr: M, steps: M }),
  },
};

/** Shrink a photo before upload: fewer pixels means fewer tokens. */
export async function shrink(file, max) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  } catch { throw new Error('That photo could not be opened. Try a JPEG or a screenshot.'); }
  finally { URL.revokeObjectURL(url); }
}
const b64 = async blob => { const a = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };

const count = u => {
  const m = dkey().slice(0, 7), all = get('usage', {}), c = all[m] || { calls: 0, in: 0, out: 0, usd: 0 };
  set('usage', { ...all, [m]: { calls: c.calls + 1, in: c.in + u.in, out: c.out + u.out, usd: c.usd + u.usd } });
};
const WHY = {
  not_granted: 'Claude was not allowed for this page.', rate_limited: 'Claude is at its usage limit. Try again later.', refused: 'Claude could not help with that one.',
  images_unavailable: 'Photos are not available here. Type a description instead.', image_rejected: 'That photo could not be read. Try another.', session_expired: 'Sign in to Claude again.',
};

export async function runAI(kind, { text = '', photo } = {}) {
  const t = TASKS[kind], state = await aiState();
  const blob = photo && await shrink(photo, kind === 'meal' ? 800 : 1100);
  if (state === 'claude') {
    try {
      const out = await sample.json(`${t.prompt}\n${text ? 'Description: ' + text + '\n' : ''}Reply with only JSON matching this schema:\n${JSON.stringify(t.schema)}`, blob ? { images: [blob] } : {});
      count({ in: 0, out: 0, usd: 0 });
      return out;
    } catch (e) { throw new Error(WHY[e.code] || 'Claude did not answer. Try again.'); }
  }
  if (state !== 'key') throw new Error('Add your Claude API key in Settings first.');
  if (!navigator.onLine) throw new Error('You are offline. AI needs a connection.');
  const model = MODELS[settings().model] ? settings().model : 'claude-opus-5-6';
  const { default: Anthropic } = await import('../vendor/anthropic.js');   // loaded only on first use
  const client = new Anthropic({ apiKey: get('apikey'), dangerouslyAllowBrowser: true, timeout: 90_000 });
  const content = [];
  if (blob) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await b64(blob) } });
  content.push({ type: 'text', text: t.prompt + (text ? '\nDescription: ' + text : '') });
  const body = { model, max_tokens: 6000, output_config: { effort: 'low', format: { type: 'json_schema', schema: t.schema } }, messages: [{ role: 'user', content }] };
  let res;
  try {
    res = model.includes('haiku') ? await client.messages.create(body)
      : await client.beta.messages.create({ ...body, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('That API key was rejected. Check it in Settings.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('Rate limited. Wait a minute and try again.');
    if (e instanceof Anthropic.APIConnectionError) throw new Error('Could not reach Claude. Check your connection.');
    if (e instanceof Anthropic.APIError) throw new Error(/credit/i.test(e.message) ? 'Your API account is out of credit.' : `Claude returned an error (${e.status}).`);
    throw e;
  }
  const p = MODELS[model], u = res.usage;
  count({ in: u.input_tokens, out: u.output_tokens, usd: (u.input_tokens * p.in + u.output_tokens * p.out) / 1e6 });
  if (res.stop_reason === 'refusal') throw new Error('Claude could not help with that one.');
  if (res.stop_reason !== 'end_turn') throw new Error('Claude did not finish. Try again.');
  return JSON.parse(res.content.filter(b => b.type === 'text').map(b => b.text).join(''));
}

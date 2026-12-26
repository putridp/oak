// Keeps the oak's record. Run once a day by GitHub, or by hand with: node record/keep.mjs
// It only ever adds. A number or a finished day that is already saved is never changed.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';

const DIR = process.env.OAK_DIR || new URL('.', import.meta.url).pathname;
const NOW = process.env.OAK_NOW ? Date.parse(process.env.OAK_NOW) : Date.now();
const DAY = 864e5, FIRST = Date.UTC(2026, 11, 25);            // the acorn went in on Christmas Day 2026
const PLACE = 'latitude=52.5&longitude=0';                      // where the oak stands
const iso = t => new Date(t).toISOString().slice(0, 10);

// ---- the public random numbers (drand, the quicknet chain) ----
const CHAIN = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971', GENESIS = 1692803367, PERIOD = 3;
const RELAYS = ['https://api.drand.sh', 'https://drand.cloudflare.com', 'https://api2.drand.sh', 'https://api3.drand.sh'];
const TURNS = [4, 5, 6, 7, 11];                                 // the five days a year that shape the tree, at noon UTC
const roundOf = t => Math.floor((t / 1000 - GENESIS) / PERIOD) + 1;

const read = f => existsSync(DIR + f) ? JSON.parse(readFileSync(DIR + f, 'utf8')) : {};
// one line to a day, so that each day's change is easy to see and the file is easy to read
const write = (f, o) => { const k = Object.keys(o).sort(); writeFileSync(DIR + f + '.new', '{\n' + k.map(x => JSON.stringify(x) + ':' + JSON.stringify(o[x])).join(',\n') + '\n}\n'); JSON.parse(readFileSync(DIR + f + '.new', 'utf8')); renameSync(DIR + f + '.new', DIR + f); };
const nap = ms => new Promise(r => setTimeout(r, ms));
async function get(url) { for (let i = 0; ; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch (e) { if (i >= 2) throw new Error(new URL(url).host + ': ' + e.message); await nap(process.env.OAK_DIR ? 1 : 4000 * (i + 1)); } } }

async function number(round) {
  let last; for (const base of RELAYS) { try {
    const j = await get(`${base}/${CHAIN}/public/${round}`), hex = /^[0-9a-f]+$/;
    if (+j.round !== round || !hex.test(j.signature || '') || !hex.test(j.randomness || '')) throw new Error(base + ': not the round asked for');
    // the number must be the hash of its signature, which is what makes it checkable later
    if (createHash('sha256').update(Buffer.from(j.signature, 'hex')).digest('hex') !== j.randomness) throw new Error(base + ': number and signature do not match');
    return [round, j.randomness, j.signature];
  } catch (e) { last = e; } } throw last; }

const trouble = [];
async function numbers() {
  const turns = read('turns.json'); let added = 0;
  for (let y = 2027; y <= new Date(NOW).getUTCFullYear(); y++) for (const m of TURNS) { const t = Date.UTC(y, m - 1, 1, 12), k = `${y}-${String(m).padStart(2, '0')}`; if (t + 6e4 < NOW && !turns[k]) { turns[k] = await number(roundOf(t)); added++; write('turns.json', turns); } }
  if (!existsSync(DIR + 'turns.json')) write('turns.json', turns);
  const files = {}; let since = 0;
  for (let t = FIRST; t + 6e4 < NOW; t += DAY) { const k = iso(t), f = `days-${k.slice(0, 4)}.json`; files[f] ??= read(f); if (files[f][k]) continue; files[f][k] = await number(roundOf(t)); added++; if (++since % 50 === 0) write(f, files[f]); await nap(process.env.OAK_DIR ? 0 : 100); if (!files[f].dirty) Object.defineProperty(files[f], 'dirty', { value: true, enumerable: false }); }
  for (const f in files) if (files[f].dirty) write(f, files[f]);
  return added;
}

// ---- the weather (Open-Meteo, CC BY 4.0), hour by hour for each finished day ----
const VARS = { t: ['temperature_2m', 1], p: ['precipitation', 1], s: ['snowfall', 2], d: ['snow_depth', 2], c: ['cloud_cover', 0], v: ['visibility', -2], w: ['wind_speed_10m', 0] };
const round = (x, n) => typeof x === 'number' && isFinite(x) ? +(Math.round(x * 10 ** n) / 10 ** n).toFixed(Math.max(0, n)) : null;
async function weather() {
  const files = {}, want = []; for (let t = FIRST; t + DAY + 3 * 36e5 < NOW; t += DAY) { const k = iso(t), f = `weather-${k.slice(0, 4)}.json`; files[f] ??= read(f); if (!files[f][k]) want.push(k); }
  let added = 0; const names = Object.values(VARS).map(v => v[0]), touched = new Set();
  const take = j => { const h = j.hourly; if (!h || !Array.isArray(h.time)) throw new Error('weather: unexpected answer'); const at = new Map(h.time.map((s, i) => [s * 1000, i]));
    for (const k of want) { const f = `weather-${k.slice(0, 4)}.json`; if (files[f][k]) continue; const i0 = at.get(Date.parse(k)); if (i0 === undefined || i0 + 24 > h.time.length) continue;
      const o = {}; for (const s in VARS) o[s] = Array.from({ length: 24 }, (_, i) => round((h[VARS[s][0]] || [])[i0 + i], VARS[s][1])); if (o.t.includes(null) || o.c.includes(null)) continue; files[f][k] = o; touched.add(f); added++; } };
  const q = `${PLACE}&hourly=${names}&timeformat=unixtime&timezone=GMT`;
  if (want.some(k => Date.parse(k) > NOW - 88 * DAY)) take(await get(`https://api.open-meteo.com/v1/forecast?${q}&past_days=${Math.min(90, Math.ceil((NOW - Date.parse(want.find(k => Date.parse(k) > NOW - 88 * DAY))) / DAY) + 1)}&forecast_days=1`));
  const old = want.filter(k => !files[`weather-${k.slice(0, 4)}.json`][k] && Date.parse(k) < NOW - 7 * DAY); // a long gap: use the archive, a year at a time
  for (const y of new Set(old.map(k => k.slice(0, 4)))) { const d = old.filter(k => k.startsWith(y)); take(await get(`https://archive-api.open-meteo.com/v1/archive?${q}&start_date=${d[0]}&end_date=${d.at(-1)}`)); }
  for (const f of touched) write(f, files[f]);
  return added;
}

// ---- the climate: each year as twelve months, which decides when the leaves come and go ----
async function climate() {
  const C = read('climate.json'), Y = new Date(NOW).getUTCFullYear(), to = iso(NOW - 6 * DAY); let added = 0;
  for (let y = 2016; y <= Y; y++) { const end = to < y + '-12-31' ? to : y + '-12-31'; if (end <= y + '-01-09' || C[y] && C[y].end >= end) continue;
    const u = `https://archive-api.open-meteo.com/v1/archive?${PLACE}&start_date=${y}-01-01&end_date=${end}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=GMT`;
    let j; try { j = await get(u + '&models=era5'); } catch { j = await get(u); }
    const d = j.daily; if (!d || !Array.isArray(d.time) || !Array.isArray(d.temperature_2m_max) || !Array.isArray(d.temperature_2m_min)) throw new Error('climate: unexpected answer');
    const T = Array(12).fill(0), R = Array(12).fill(0), N = Array(12).fill(0);
    d.time.forEach((s, i) => { const hi = d.temperature_2m_max[i], lo = d.temperature_2m_min[i], m = +String(s).slice(5, 7) - 1; if (typeof hi !== 'number' || typeof lo !== 'number' || !(m >= 0 && m < 12)) return; T[m] += (hi + lo) / 2; N[m]++; R[m] += (d.precipitation_sum || [])[i] || 0; });
    if (N.reduce((a, b) => a + b) < 9) throw new Error('climate: too few days for ' + y);
    if (C[y] && N.reduce((a, b) => a + b) < C[y].N.reduce((a, b) => a + b)) continue; // never swap a fuller year for a thinner one
    C[y] = { T: T.map((v, i) => N[i] ? +(v / N[i]).toFixed(2) : null), R: R.map(v => +v.toFixed(1)), N, end }; added++; write('climate.json', C); await nap(process.env.OAK_DIR ? 0 : 1500); }
  return added;
}

for (const [name, job] of [['random numbers', numbers], ['days of weather', weather], ['years of climate', climate]]) { try { console.log(name + ' added or brought up to date:', await job()); } catch (e) { trouble.push(name + ': ' + e.message); } }
if (trouble.length) { console.error('Could not finish. Whatever was missed will be collected next time.\n' + trouble.join('\n')); process.exitCode = 1; }

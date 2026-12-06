'use strict';
// Mannschaftspässe aus VeVeTo (HPBV, öffentliche Schnittstelle ohne Login) für die Aufstellung am Ligaspieltag.
// Ablage in state.liga.pass[Mannschaftsname] = { at, list: [{ name: 'Vorname Nachname', nr: Passnummer }] }.
// Die Namen und Passnummern stehen in VeVeTo öffentlich; geladen wird nur für laufende Spieltage (Heim + Gast).
// Die Gastmannschaft wird über die Begegnung gefunden (unsere Mannschaft + Datum), weil VeVeTo die Vereine
// anders schreibt als der Spielplan (z. B. „Billardverein Kahl a. Main e.V. 2“ statt „BV Kahl a. Main 2“).
const BASE = 'https://hpbv-veveto.de';
const DAY = 12 * 3600e3;
const tkey = s => String(s || '').toLowerCase().replace(/\be\.\s*v\.?/g, ' ').replace(/[^a-z0-9äöüß]/g, '');
const vdate = s => { const m = /^(\d\d)\.(\d\d)\.(\d{4})/.exec(String(s || '')); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };

function create({ fetchFn = globalThis.fetch, onChange = () => {}, log = () => {} } = {}) {
  const busy = new Set(), plans = {}; // plans: Staffel → { at, p: Promise<Spiele> }
  const getJson = async url => {
    const r = await fetchFn(url, { signal: AbortSignal.timeout(20000), headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('VeVeTo antwortet mit ' + r.status);
    return r.json();
  };
  // Alle Begegnungen einer Staffel (Hin- und Rückrunde), eine Stunde zwischengespeichert
  function plan(season, staffel) {
    const c = plans[staffel];
    if (c && Date.now() - c.at < 3600e3) return c.p;
    const p = Promise.all([1, 2].map(leg => getJson(`${BASE}/api/season/${season}/${staffel}/league/leg/${leg}/matches/public?start=0&length=1000`)))
      .then(js => js.flatMap(j => j.data || []));
    plans[staffel] = { at: Date.now(), p };
    p.catch(() => delete plans[staffel]);
    return p;
  }
  // VeVeTo-ID der Heim- bzw. Gastmannschaft eines Spieltags
  async function teamId(L, d, side) {
    const cfg = L.veveto || {}, staffel = (cfg.staffel || {})[d.liga];
    if (!staffel) throw new Error('Keine VeVeTo-Staffel für ' + d.liga);
    const ms = await plan(cfg.saison, staffel), name = side ? d.away : d.home;
    const m = ms.find(x => vdate(x.date) === d.date && tkey(x.home_team) === tkey(d.home));
    if (m) return side ? m.guest_team_id : m.home_team_id;
    const x = ms.find(y => tkey(y.home_team) === tkey(name) || tkey(y.guest_team) === tkey(name));
    if (x) return tkey(x.home_team) === tkey(name) ? x.home_team_id : x.guest_team_id;
    throw new Error('Mannschaft nicht in VeVeTo gefunden: ' + name);
  }
  async function load(L, d, side) {
    const cfg = L.veveto || {}, id = await teamId(L, d, side);
    const j = await getJson(`${BASE}/api/1/season/${cfg.saison}/team/${id}/pass?start=0&length=100`);
    const list = (j.data || []).map(p => ({ name: `${String(p.first_name || '').trim()} ${String(p.last_name || '').trim()}`.replace(/\s+/g, ' ').trim(), nr: p.hpbv_pass_number || null }))
      .filter(p => p.name).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    L.pass = L.pass || {};
    L.pass[side ? d.away : d.home] = { at: Date.now(), list };
  }
  // Fehlende oder alte Pässe der laufenden Spieltage nacheinander im Hintergrund laden (force: sofort neu)
  function need(L, force) {
    if (!L || !L.veveto || typeof fetchFn !== 'function') return;
    const want = [];
    Object.values(L.days || {}).filter(d => d.stage !== 'done').forEach(d => [0, 1].forEach(side => {
      const n = side ? d.away : d.home, p = (L.pass || {})[n];
      if ((force || !p || Date.now() - p.at > DAY) && !busy.has(n) && !want.some(w => w[2] === n)) want.push([d, side, n]);
    }));
    want.forEach(w => busy.add(w[2]));
    (async () => {
      for (const [d, side, n] of want) {
        try { await load(L, d, side); onChange(n); } catch (e) { log(`Mannschaftspass ${n}: ${e.message}`); } finally { busy.delete(n); }
      }
    })();
  }
  // Alle Spieler aus den Mannschaftspässen unserer eigenen Mannschaften (für die Vereinsliste der Anzeigetafel)
  async function club(L) {
    if (!L || !L.veveto || typeof fetchFn !== 'function') throw new Error('VeVeTo ist nicht eingeschaltet.');
    const out = [];
    for (const t of L.teams || []) {
      const f = (L.fixtures || []).find(x => x.team === t.id);
      if (!f) continue;
      const side = tkey(f.away) === tkey(t.name) ? 1 : 0;
      const id = await teamId(L, { liga: t.liga, date: f.date, home: f.home, away: f.away }, side);
      const j = await getJson(`${BASE}/api/1/season/${L.veveto.saison}/team/${id}/pass?start=0&length=100`);
      const list = (j.data || []).map(p => `${String(p.first_name || '').trim()} ${String(p.last_name || '').trim()}`.replace(/\s+/g, ' ').trim()).filter(Boolean);
      out.push({ team: t.name, list });
    }
    return out;
  }
  return { need, load, club };
}

module.exports = { create };

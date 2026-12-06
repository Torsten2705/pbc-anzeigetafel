'use strict';
// Minutensicherung des laufenden Turniers und der laufenden Ligaspieltage.
// Je Turnier bzw. Spieltag ein Ordner data/sicherung/<id>/ mit den letzten 10 Ständen
// (<Zeitstempel>.json). Gesichert wird nur, wenn sich seit der letzten Sicherung etwas geändert hat.
// Archiv, Anmeldungen und Einstellungen sind nicht Teil davon.
const fs = require('node:fs');
const path = require('node:path');

const KEEP = 10;
const safeId = id => /^[\w-]{1,80}$/.test(String(id)) ? String(id) : null;

// Was gerade läuft: das aktuelle Turnier (solange nicht beendet) und alle offenen Spieltage
function active(state) {
  const out = [];
  if (state.current && state.current.stage !== 'done') out.push(state.current);
  for (const d of Object.values((state.liga && state.liga.days) || {})) if (d.stage !== 'done') out.push(d);
  return out.filter(c => safeId(c.id));
}

function create(dataDir) {
  const ROOT = path.join(dataDir, 'sicherung');
  const last = new Map(); // id → zuletzt gesicherter Inhalt (gegen doppelte Sicherungen)
  const dir = id => path.join(ROOT, id);

  function files(id) {
    if (!safeId(id)) return [];
    try { return fs.readdirSync(dir(id)).filter(f => /^\d{13}\.json$/.test(f)).sort().reverse(); } catch { return []; }
  }
  function write(c, force) {
    const json = JSON.stringify(c);
    if (!force && last.get(c.id) === json) return false;
    if (!last.has(c.id)) { const f = files(c.id)[0]; if (f && !force) { try { if (fs.readFileSync(path.join(dir(c.id), f), 'utf8') === json) { last.set(c.id, json); return false; } } catch { /* neu */ } } }
    fs.mkdirSync(dir(c.id), { recursive: true });
    let ts = Date.now();
    while (fs.existsSync(path.join(dir(c.id), ts + '.json'))) ts++;
    const file = path.join(dir(c.id), ts + '.json');
    fs.writeFileSync(file + '.tmp', json);
    fs.renameSync(file + '.tmp', file);
    last.set(c.id, json);
    for (const old of files(c.id).slice(KEEP)) { try { fs.unlinkSync(path.join(dir(c.id), old)); } catch { /* egal */ } }
    return true;
  }
  // Einmal je Minute aufrufen
  function tick(state) { let n = 0; for (const c of active(state)) { try { if (write(c)) n++; } catch (e) { console.error('[Sicherung]', e.message); } } return n; }

  function read(id, ts) {
    if (!safeId(id) || !/^\d{13}$/.test(String(ts))) throw new Error('Sicherung nicht gefunden.');
    try { return JSON.parse(fs.readFileSync(path.join(dir(id), ts + '.json'), 'utf8')); } catch { throw new Error('Sicherung nicht gefunden oder beschädigt.'); }
  }
  const short = c => {
    const ms = Object.values(c.matches || {}).filter(m => !m.bye && m.p && m.p.some(Boolean));
    const live = ms.filter(m => ['live', 'confirm'].includes(m.status));
    return { done: ms.filter(m => m.status === 'done').length, total: ms.length, live: live.length,
      stand: live.map(m => `Tisch ${m.table}: ${m.score[0]} : ${m.score[1]}`).slice(0, 6).join(' · ') };
  };
  // Liste für die Turnierleitung: je laufendem Turnier/Spieltag die Stände (neueste zuerst)
  function list(state) {
    return active(state).map(c => ({
      id: c.id, name: c.name, kind: c.kind === 'liga' ? 'liga' : 'turnier',
      items: files(c.id).map(f => { const ts = +f.slice(0, 13); let info = null; try { info = short(read(c.id, ts)); } catch { /* beschädigt */ } return { ts, info }; }).filter(x => x.info),
    }));
  }
  // Stand zurückholen – nur dieses Turnier bzw. diesen Spieltag. Der jetzige Stand wird vorher gesichert.
  function restore(state, id, ts) {
    const c = active(state).find(x => x.id === id);
    if (!c) throw new Error('Dieses Turnier bzw. dieser Spieltag läuft nicht mehr.');
    const data = read(id, ts);
    if (data.id !== id) throw new Error('Sicherung passt nicht.');
    write(c); // nur wenn sich seit der letzten Sicherung bzw. dem letzten Zurückholen etwas geändert hat
    if (state.current && state.current.id === id) state.current = data;
    else state.liga.days[data.fid] = data;
    last.set(id, JSON.stringify(data));
    return data;
  }
  // Start mit beschädigter Hauptdatei: laufendes Turnier und laufende Spieltage aus den Sicherungen holen
  function recover(state) {
    let ids = [];
    try { ids = fs.readdirSync(ROOT).filter(safeId); } catch { return []; }
    const got = [];
    const newest = ids.map(id => { for (const f of files(id)) { try { return { id, ts: +f.slice(0, 13), c: read(id, f.slice(0, 13)) }; } catch { /* nächste */ } } return null; }).filter(Boolean);
    const tour = newest.filter(x => x.c.kind !== 'liga' && x.c.stage !== 'done').sort((a, b) => b.ts - a.ts)[0];
    if (tour && !state.current) { state.current = tour.c; got.push(tour.c.name); }
    for (const x of newest.filter(x => x.c.kind === 'liga' && x.c.stage !== 'done')) {
      if (!state.liga.days[x.c.fid]) { state.liga.days[x.c.fid] = x.c; got.push(x.c.name); }
    }
    return got;
  }
  return { tick, list, restore, recover, KEEP, dir: ROOT };
}

module.exports = { create, active };

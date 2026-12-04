'use strict';
// Spielführer-PINs: je Mannschaft eine 6-stellige PIN (Datei data/spielfuehrer.json, nicht im
// öffentlichen Zustand). Der Vorstand vergibt eine Start-PIN, beim ersten Anmelden wählt der
// Spielführer seine eigene. Angemeldet wird mit Mannschaft + PIN.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// Selbst gewählte PIN: 6 Ziffern, nicht zu leicht zu raten
function weak(p) {
  p = String(p == null ? '' : p);
  if (!/^\d{6}$/.test(p)) return 'Die PIN muss genau 6 Ziffern haben.';
  const d = [...p].map(Number), step = d.slice(1).map((x, i) => (x - d[i] + 10) % 10);
  if (new Set(d).size === 1 || step.every(s => s === 1) || step.every(s => s === 9)) return 'Diese PIN ist zu leicht zu erraten (z. B. 111111 oder 123456). Bitte eine andere wählen.';
  if (p.slice(0, 2).repeat(3) === p || p.slice(0, 3).repeat(2) === p) return 'Diese PIN ist zu leicht zu erraten (Muster wie 121212). Bitte eine andere wählen.';
  return '';
}
const startPin = () => String(crypto.randomInt(100000, 1000000));

function create(dataDir) {
  const FILE = path.join(dataDir, 'spielfuehrer.json');
  let P = { pins: {}, own: {} };
  try { P = Object.assign(P, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch { /* erster Start */ }
  P.own = P.own || {};
  const save = () => { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(P, null, 1)); fs.renameSync(FILE + '.tmp', FILE); };
  // Jede Mannschaft bekommt eine Start-PIN (neue Mannschaften automatisch)
  function ensure(teams) {
    let changed = false;
    for (const t of teams || []) if (!P.pins[t.id]) { P.pins[t.id] = startPin(); changed = true; }
    if (changed) save();
  }
  // Stimmt die PIN der Mannschaft? Dann { team, must } (must: Start-PIN, eigene noch nicht gewählt)
  function check(team, pin) { const p = P.pins[team]; return p && same(pin, p) ? { team, must: !P.own[team] } : null; }
  function setOwn(team, neu) { const w = weak(neu); if (w) throw new Error(w); if (same(neu, P.pins[team])) throw new Error('Bitte eine neue PIN wählen, nicht die Start-PIN.'); P.pins[team] = String(neu); P.own[team] = true; save(); }
  function renew(team) { if (!P.pins[team]) throw new Error('Mannschaft nicht gefunden.'); P.pins[team] = startPin(); delete P.own[team]; save(); }
  // Für den Admin: Start-PINs sichtbar, selbst gewählte nicht
  const all = () => Object.fromEntries(Object.entries(P.pins).map(([k, v]) => [k, P.own[k] ? null : v]));
  const own = () => Object.assign({}, P.own);
  return { ensure, check, setOwn, renew, all, own };
}

module.exports = { create, same, weak, startPin };

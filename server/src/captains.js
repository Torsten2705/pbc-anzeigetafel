'use strict';
// Spielführer-PINs: je Mannschaft eine eigene 6-stellige PIN (Datei data/spielfuehrer.json,
// nicht im öffentlichen Zustand). Der Spielführer bearbeitet damit nur die Spieltage seiner Mannschaft.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

function create(dataDir, adminPin, taken) {
  const FILE = path.join(dataDir, 'spielfuehrer.json');
  let P = { pins: {} };
  try { P = Object.assign(P, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch { /* erster Start */ }
  const save = () => { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(P, null, 1)); fs.renameSync(FILE + '.tmp', FILE); };
  const newPin = () => { let p; do p = String(crypto.randomInt(100000, 1000000)); while (p === String(adminPin) || Object.values(P.pins).includes(p) || (taken && taken(p))); return p; };
  // Jede Mannschaft bekommt eine PIN (neue Mannschaften automatisch)
  function ensure(teams) {
    let changed = false;
    for (const t of teams || []) if (!P.pins[t.id]) { P.pins[t.id] = newPin(); changed = true; }
    if (changed) save();
  }
  // Mannschaft zur PIN (oder null)
  function who(pin) {
    let hit = null;
    for (const [team, p] of Object.entries(P.pins)) if (same(pin, p)) hit = team;
    return hit;
  }
  function renew(team) { if (!P.pins[team]) throw new Error('Mannschaft nicht gefunden.'); P.pins[team] = newPin(); save(); }
  const has = pin => Object.values(P.pins).includes(String(pin));
  return { ensure, who, renew, has, all: () => Object.assign({}, P.pins) };
}

module.exports = { create, same };

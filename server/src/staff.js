'use strict';
// Turnierleitung: Personen mit eigener 6-stelliger PIN (Datei data/turnierleitung.json,
// nicht im öffentlichen Zustand). Sie dürfen Turniere leiten, aber keine Zugänge, Liga
// oder Vereinsliste verwalten – das bleibt der Admin-PIN vorbehalten.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { same } = require('./captains');

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

function create(dataDir, taken) {
  const FILE = path.join(dataDir, 'turnierleitung.json');
  let P = { list: [] };
  try { P = Object.assign(P, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch { /* erster Start */ }
  const save = () => { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(P, null, 1)); fs.renameSync(FILE + '.tmp', FILE); };
  const pins = () => P.list.map(x => x.pin);
  const newPin = () => { let p; do p = String(crypto.randomInt(100000, 1000000)); while (pins().includes(p) || (taken && taken(p))); return p; };
  const get = id => { const x = P.list.find(s => s.id === id); if (!x) throw new Error('Person nicht gefunden.'); return x; };

  function add(name, role) {
    name = clean(name, 40); role = clean(role, 40);
    if (!name) throw new Error('Bitte einen Namen eingeben.');
    if (P.list.length >= 50) throw new Error('Höchstens 50 Personen.');
    if (P.list.some(x => x.name.toLowerCase() === name.toLowerCase())) throw new Error('Diesen Namen gibt es schon.');
    const x = { id: 's' + crypto.randomBytes(4).toString('hex'), name, role, pin: newPin(), on: true, last: 0 };
    P.list.push(x); save();
    return x;
  }
  function toggle(id) { const x = get(id); x.on = !x.on; save(); }
  function renew(id) { const x = get(id); x.pin = newPin(); save(); }
  function remove(id) { get(id); P.list = P.list.filter(x => x.id !== id); save(); }
  // Person zur PIN (nur freigeschaltete) oder null
  function who(pin) {
    let hit = null;
    for (const x of P.list) if (same(pin, x.pin) && x.on) hit = x;
    return hit ? { id: hit.id, name: hit.name, role: hit.role } : null;
  }
  // „zuletzt angemeldet“ merken (höchstens einmal je Minute speichern)
  function touch(id) { const x = P.list.find(s => s.id === id); if (x && Date.now() - (x.last || 0) > 60000) { x.last = Date.now(); save(); } }
  const has = pin => pins().includes(String(pin));
  const list = () => P.list.map(x => Object.assign({}, x));
  return { add, toggle, renew, remove, who, touch, has, list };
}

module.exports = { create };

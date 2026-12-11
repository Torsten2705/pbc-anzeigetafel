'use strict';
// Turnierleitung: Personen mit eigener PIN (Datei data/turnierleitung.json, nicht im öffentlichen
// Zustand). Der Admin legt die Person an und bekommt eine Start-PIN; beim ersten Anmelden wählt die
// Person ihre eigene PIN, die der Admin nicht mehr sieht. Angemeldet wird mit Name + PIN.
// Rechte: Turniere leiten – Zugänge und Vereinsliste bleiben beim Admin. Mit „liga“ (z. B. Sportwart)
// zusätzlich die Ligaspieltage aller Mannschaften auf /liga/admin.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { same, weak, startPin } = require('./captains');

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

function create(dataDir) {
  const FILE = path.join(dataDir, 'turnierleitung.json');
  let P = { list: [] };
  try { P = Object.assign(P, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch { /* erster Start */ }
  const save = () => { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(P, null, 1)); fs.renameSync(FILE + '.tmp', FILE); };
  const get = id => { const x = P.list.find(s => s.id === id); if (!x) throw new Error('Person nicht gefunden.'); return x; };

  function add(name, role) {
    name = clean(name, 40); role = clean(role, 40);
    if (!name) throw new Error('Bitte einen Namen eingeben.');
    if (P.list.length >= 50) throw new Error('Höchstens 50 Personen.');
    if (P.list.some(x => x.name.toLowerCase() === name.toLowerCase())) throw new Error('Diesen Namen gibt es schon.');
    const x = { id: 's' + crypto.randomBytes(4).toString('hex'), name, role, pin: startPin(), own: false, on: true, last: 0 };
    P.list.push(x); save();
    return x;
  }
  function toggle(id) { const x = get(id); x.on = !x.on; save(); }
  function toggleLiga(id) { const x = get(id); x.liga = !x.liga; save(); }
  function renew(id) { const x = get(id); x.pin = startPin(); x.own = false; save(); }
  function remove(id) { get(id); P.list = P.list.filter(x => x.id !== id); save(); }
  // Stimmt die PIN dieser (freigeschalteten) Person? must: Start-PIN, eigene noch nicht gewählt
  function check(id, pin) { const x = P.list.find(s => s.id === id && s.on); return x && same(pin, x.pin) ? { id: x.id, name: x.name, role: x.role, must: !x.own, liga: !!x.liga } : null; }
  function setOwn(id, neu) { const x = get(id), w = weak(neu); if (w) throw new Error(w); if (same(neu, x.pin)) throw new Error('Bitte eine neue PIN wählen, nicht die Start-PIN.'); x.pin = String(neu); x.own = true; save(); }
  // „zuletzt angemeldet“ merken (höchstens einmal je Minute speichern)
  function touch(id) { const x = P.list.find(s => s.id === id); if (x && Date.now() - (x.last || 0) > 60000) { x.last = Date.now(); save(); } }
  // Für den Admin: Start-PINs sichtbar, selbst gewählte nicht
  const list = () => P.list.map(x => Object.assign({}, x, { pin: x.own ? null : x.pin }));
  // Für die Startseite: nur Namen der freigeschalteten Personen
  const names = () => P.list.filter(x => x.on).map(x => ({ id: x.id, name: x.name, role: x.role }));
  // Irgendeine freigeschaltete Person mit dieser (selbst gewählten) PIN – für die Einstellungen der Anzeigetafel
  function any(pin, liga) { const x = P.list.find(s => s.on && s.own && (!liga || s.liga) && same(pin, s.pin)); return x ? { id: x.id, name: x.name, role: x.role } : null; }
  return { add, toggle, toggleLiga, renew, remove, check, any, setOwn, touch, list, names };
}

module.exports = { create };

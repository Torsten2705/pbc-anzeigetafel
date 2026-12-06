'use strict';
// Löscht alle Turniere (laufendes + Archiv) samt ihrer Minutensicherungen.
// Ligaspieltage, Vereinsstatistik, Zugänge und Einstellungen bleiben unberührt.
// Mit --auch-anmeldungen werden zusätzlich alle Ausschreibungen/Anmeldelisten gelöscht.
// Vorher wird data/stand.json nach data/stand.vor-loeschen-<Zeit>.json kopiert.
// Nur bei gestopptem Server ausführen (sonst schreibt der Server seinen Stand wieder zurück):
//   docker compose stop app
//   docker compose run --rm --no-deps app node src/werkzeuge/turniere-loeschen.js
//   docker compose start app
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data');
const FILE = path.join(DATA_DIR, 'stand.json');
const mitAnm = process.argv.includes('--auch-anmeldungen');

if (!fs.existsSync(FILE)) { console.log('Keine Datei', FILE, '– nichts zu löschen.'); process.exit(0); }
const state = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 23);
const copy = path.join(DATA_DIR, `stand.vor-loeschen-${stamp}.json`);
fs.copyFileSync(FILE, copy);

const tours = [].concat(state.current && state.current.kind !== 'liga' ? [state.current] : [], state.archive || []);
console.log(tours.length ? `Lösche ${tours.length} Turnier(e):` : 'Keine Turniere angelegt.');
for (const t of tours) console.log('  -', t.name || '(ohne Name)', t.stage === 'done' ? '(beendet)' : t === state.current ? '(läuft gerade)' : '(abgebrochen)');
state.current = null;
state.archive = [];

const sus = state.signups || [];
if (mitAnm) {
  console.log(sus.length ? `Lösche ${sus.length} Ausschreibung(en):` : 'Keine Ausschreibungen angelegt.');
  for (const s of sus) console.log('  -', s.name || '(ohne Name)', `(${(s.entries || []).length} Anmeldungen)`);
  state.signups = [];
} else if (sus.length) {
  console.log(`Nicht gelöscht: ${sus.length} Ausschreibung(en): ${sus.map(s => s.name).join(', ')}`);
  console.log('  Zum Löschen den Befehl mit --auch-anmeldungen wiederholen.');
}

// Minutensicherungen der gelöschten Turniere entfernen (Ligaspieltage bleiben)
const SICH = path.join(DATA_DIR, 'sicherung');
let n = 0;
for (const t of tours) {
  if (!/^[\w-]{1,80}$/.test(String(t.id || ''))) continue;
  const d = path.join(SICH, t.id);
  if (fs.existsSync(d)) { fs.rmSync(d, { recursive: true, force: true }); n++; }
}
// auch Sicherungen von Turnieren, die nirgends mehr stehen (keine Ligaspieltage)
try {
  for (const id of fs.readdirSync(SICH)) {
    const d = path.join(SICH, id);
    const f = fs.readdirSync(d).filter(x => x.endsWith('.json')).sort().pop();
    if (!f) continue;
    let c = null; try { c = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); } catch { continue; }
    if (c && c.kind !== 'liga') { fs.rmSync(d, { recursive: true, force: true }); n++; }
  }
} catch { /* kein Ordner */ }

fs.writeFileSync(FILE + '.tmp', JSON.stringify(state));
fs.renameSync(FILE + '.tmp', FILE);
console.log(`Fertig. ${n} Sicherungsordner entfernt. Kopie des alten Stands: ${path.basename(copy)}`);

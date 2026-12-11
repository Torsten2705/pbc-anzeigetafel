// Prüft die Knopf-Aktionen der Seiten (Objekt „A“): Jeder Name darf nur einmal vorkommen.
// Hintergrund: Zwei Aktionen hießen „pick“ (14.1-Kugeln und Namensvorschlag) – die zweite hat die erste
// stillschweigend überschrieben, und die 14.1-Kugeltasten taten nichts mehr.
const fs = require('fs'), path = require('path');
const PUB = path.join(__dirname, '..', 'public');
const files = ['tafel/index.html', ...fs.readdirSync(PUB).filter(f => f.endsWith('.html'))];
let checked = 0, bad = [];
for (const f of files) {
  const s = fs.readFileSync(path.join(PUB, f), 'utf8');
  const i = s.search(/const A\s*=\s*\{/);
  if (i < 0) continue;
  // Ende des Objekts: passende schließende Klammer suchen (Strings/Template-Literale grob überspringen)
  let d = 0, j = s.indexOf('{', i), q = null;
  for (; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === '"' || c === "'" || c === '`') { q = c; continue }
    if (c === '{') d++; else if (c === '}' && --d === 0) break;
  }
  const body = s.slice(i, j);
  // nur Schlüssel auf der obersten Ebene: Zeilenanfang mit zwei Leerzeichen oder nach „},“
  const keys = [...body.matchAll(/(?:^ {2}|\},\s*)([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/gm)].map(m => m[1]);
  const seen = new Set();
  for (const k of keys) { if (seen.has(k)) bad.push(`${f}: Aktion „${k}“ doppelt`); seen.add(k) }
  checked++;
}
// Klick-Weichen „if(a==='name')“ (Leitung, Liga …): jeder Name nur einmal je Seite
let handlers = 0;
for (const f of files) {
  const s = fs.readFileSync(path.join(PUB, f), 'utf8'), seen = new Set();
  for (const m of s.matchAll(/if\(a===(['"])([\w-]+)\1\)/g)) { if (seen.has(m[2])) bad.push(`${f}: Klick-Aktion „${m[2]}“ doppelt`); seen.add(m[2]); handlers++ }
}
if (bad.length) { console.error('FEHLER:\n' + bad.join('\n')); process.exit(1) }
console.log(`OK, Seiten: ${checked} Aktions-Objekte und ${handlers} Klick-Weichen ohne doppelte Namen.`);

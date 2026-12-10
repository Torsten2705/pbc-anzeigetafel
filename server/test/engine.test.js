'use strict';
// Spielt viele zufällige Turniere komplett durch und prüft die Regeln des Turnierbaums.
const assert = require('node:assert');
const E = require('../src/engine');

function play(t, rnd) {
  let guard = 0;
  while (t.stage !== 'done') {
    const active = Object.values(t.matches).filter(m => E.ACTIVE.includes(m.status));
    // nie ein Spieler an zwei Tischen gleichzeitig
    const names = active.flatMap(m => m.p);
    assert.strictEqual(new Set(names).size, names.length, 'Spieler doppelt aktiv');
    assert.ok(active.every(m => m.table >= 1 && m.table <= t.tables));
    assert.strictEqual(new Set(active.map(m => m.table)).size, active.length, 'Tisch doppelt belegt');
    assert.ok(active.length > 0, 'Turnier steckt fest');
    const m = active[Math.floor(rnd() * active.length)];
    const race = E.raceFor(t, m);
    if (t.choices) assert.throws(() => E.tableAction(t, { a: 'lag', id: m.id, table: m.table, k: 0 }), /Disziplin/);
    E.tableAction(t, { a: 'lag', id: m.id, table: m.table, k: 0, disc: t.choices ? t.choices[Math.floor(rnd() * t.choices.length)] : undefined });
    if (t.choices) assert.ok(t.choices.includes(m.disc), 'Multiball: Disziplin der Partie gewählt');
    const w = rnd() < 0.5 ? 0 : 1;
    const other = Math.floor(rnd() * race);
    for (let i = 0; i < other; i++) E.tableAction(t, { a: 'rack', id: m.id, table: m.table, k: 1 - w, d: 1 });
    for (let i = 0; i < race; i++) E.tableAction(t, { a: 'rack', id: m.id, table: m.table, k: w, d: 1 });
    assert.strictEqual(m.status, 'confirm');
    E.tableAction(t, { a: 'confirm', id: m.id, table: m.table, k: 0 });
    assert.strictEqual(m.status, 'confirm', 'eine Bestätigung reicht nicht');
    E.tableAction(t, { a: 'confirm', id: m.id, table: m.table, k: 1 });
    assert.strictEqual(m.status, 'done');
    assert.ok(++guard < 5000);
  }
  return t;
}

let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const players = n => Array.from({ length: n }, (_, i) => 'Spieler ' + (i + 1));
let count = 0;

for (let n = 2; n <= 40; n++) for (let rep = 0; rep < 3; rep++) {
  const t = play(E.create({ mode: 'ko', players: players(n), tables: 6, race: 3 }, rnd), rnd);
  const real = Object.values(t.matches).filter(m => !m.bye);
  assert.strictEqual(real.length, n - 1, 'K.-o.: n-1 Spiele');
  assert.ok(t.players.includes(t.champion)); count++;
}

for (let n = 9; n <= 64; n++) for (let rep = 0; rep < 3; rep++) {
  const t = play(E.create({ mode: 'double', players: players(n), tables: 6, race: 3 }, rnd), rnd);
  const ms = Object.values(t.matches).filter(m => !m.bye);
  const losses = {}; ms.forEach(m => { const l = m.p[1 - m.winner]; losses[l] = (losses[l] || 0) + 1; });
  const koLosers = new Set(ms.filter(m => m.stage === 'K').map(m => m.p[1 - m.winner]));
  assert.strictEqual(koLosers.size, 7, 'letzte 8: 7 Verlierer');
  for (const p of t.players) {
    if (p === t.champion) continue;
    const pre = ms.filter(m => m.stage !== 'K' && m.p[1 - m.winner] === p).length;
    if (koLosers.has(p)) assert.ok(pre <= 1, p + ' hatte schon 2 Niederlagen vor den letzten 8');
    else assert.strictEqual(pre, 2, p + ' ist ohne 2 Niederlagen ausgeschieden');
  }
  const qf = ms.filter(m => m.stage === 'K' && m.label === 'Viertelfinale');
  assert.strictEqual(qf.length, 4); count++;
}

// Doppel-K.-o. bis zum Schluss: jeder außer dem Sieger scheidet mit genau 2 Niederlagen aus,
// der Sieger hat höchstens 1; Entscheidungsspiel nur, wenn der Spieler aus der Gewinnerrunde das Finale verliert
let resets = 0, noReset = 0;
for (let n = 3; n <= 40; n++) for (let rep = 0; rep < 3; rep++) {
  const t = play(E.create({ mode: 'double2', players: players(n), tables: 6, race: 3 }, rnd), rnd);
  const ms = Object.values(t.matches).filter(m => !m.bye && !m.skip);
  const losses = {}; ms.forEach(m => { const l = m.p[1 - m.winner]; losses[l] = (losses[l] || 0) + 1; });
  for (const p of t.players) {
    if (p === t.champion) assert.ok((losses[p] || 0) <= 1, 'Sieger höchstens 1 Niederlage');
    else assert.strictEqual(losses[p], 2, p + ' muss genau 2 Niederlagen haben (n=' + n + ')');
  }
  const fin = Object.values(t.matches).find(m => m.label === 'Finale'), re = t.matches[t.finalId];
  assert.ok(re.resetOf === fin.id);
  if (fin.winner === 0) { assert.ok(re.skip); assert.strictEqual(t.champion, fin.p[0]); noReset++; }
  else { assert.ok(!re.skip && re.status === 'done'); assert.strictEqual(t.champion, re.p[re.winner]); resets++; }
  assert.strictEqual(ms.length, 2 * n - 2 + (fin.winner === 1 ? 1 : 0), 'Anzahl Spiele im Doppel-K.-o.');
  count++;
}
assert.ok(resets > 0 && noReset > 0, 'beide Final-Fälle kommen vor');
assert.throws(() => E.create({ mode: 'double2', players: players(2) }), /mindestens 3/);

// Sudden Death: jeder hat 3 (bzw. L) Leben, jede Niederlage kostet eins, bis nur noch einer übrig ist
for (let n = 3; n <= 24; n++) for (const L of [1, 2, 3]) for (const tables of [1, 3, 6]) {
  const t = play(E.create({ mode: 'sudden', lives: L, players: players(n), tables, race: 2 }, rnd), rnd);
  const ms = Object.values(t.matches);
  assert.ok(ms.every(m => m.status === 'done'), 'keine offenen Spiele');
  assert.strictEqual(E.alive(t).length, 1); assert.strictEqual(E.alive(t)[0], t.champion);
  assert.strictEqual(t.out.length, n - 1, 'alle anderen ausgeschieden');
  const losses = {}; ms.forEach(m => { const l = m.p[1 - m.winner]; losses[l] = (losses[l] || 0) + 1; });
  t.players.forEach(p => assert.strictEqual(losses[p] || 0, L - t.life[p], 'Leben = Start − Niederlagen'));
  t.out.forEach(p => assert.strictEqual(losses[p], L, p + ' raus nach ' + L + ' Niederlagen'));
  assert.strictEqual(ms.length, n * L - t.life[t.champion], 'Anzahl Spiele');
  ms.forEach(m => assert.notStrictEqual(m.p[0], m.p[1]));
  count++;
}
{ // Gegner: In den ersten Spielen niemand zweimal gegen denselben, solange es noch neue Gegner gibt
  const t = E.create({ mode: 'sudden', players: players(8), tables: 4, race: 1 }, rnd);
  const ms = Object.values(t.matches);
  assert.strictEqual(ms.length, 4, '8 Spieler, 4 Tische: 4 Spiele sofort');
  assert.strictEqual(new Set(ms.flatMap(m => m.p)).size, 8);
  assert.throws(() => E.create({ mode: 'sudden', players: players(2) }), /mindestens 3/);
}

// Multiball: Wer das Ausstoßen gewinnt, wählt 8-, 9- oder 10-Ball (Light: nur 9 oder 10)
for (const [disc, ch] of [['multi', ['8', '9', '10']], ['multiL', ['9', '10']]]) for (const mode of ['ko', 'double2', 'double']) {
  const t = E.create({ mode, disc, players: players(mode === 'double' ? 12 : 7), tables: 4, race: 3 }, rnd);
  assert.deepStrictEqual(t.choices, ch);
  const m = Object.values(t.matches).find(x => x.status === 'called');
  if (disc === 'multiL') assert.throws(() => E.tableAction(t, { a: 'lag', id: m.id, table: m.table, k: 1, disc: '8' }), /Disziplin/);
  E.tableAction(t, { a: 'lag', id: m.id, table: m.table, k: 1, disc: '10' });
  assert.strictEqual(m.disc, '10'); assert.strictEqual(m.breaker, 1);
  E.adminAction(t, { a: 'recall', id: m.id });
  assert.strictEqual(m.disc, null, 'vom Tisch genommen: neu wählen');
  play(t, rnd); count++;
}

// Später spielen (Spieler fehlt): Spiel geht hinter alle wartenden Spiele, der Tisch bekommt das nächste
for (const mode of ['ko', 'groups', 'double2']) {
  const t = E.create({ mode, players: players(12), tables: 2, race: 3, groups: 3, adv: 2 }, rnd);
  const m = Object.values(t.matches).find(x => x.status === 'called');
  const tb = m.table, waiting = Object.values(t.matches).filter(x => x.status === 'ready');
  E.adminAction(t, { a: 'later', id: m.id });
  assert.strictEqual(m.status, 'ready', mode + ': zurückgestellt wartet');
  const now = Object.values(t.matches).find(x => x.table === tb && E.ACTIVE.includes(x.status));
  assert.ok(now && now !== m, mode + ': anderes Spiel am Tisch');
  const q = Object.values(t.matches).filter(x => x.status === 'ready').sort(E.queueOrder);
  if (waiting.length > 1) assert.strictEqual(q[q.length - 1], m, mode + ': hinten in der Warteschlange');
  // Spieler ist da: wieder aufrufen → vorne in der Warteschlange, nächster freier Tisch
  E.adminAction(t, { a: 'sooner', id: m.id });
  assert.strictEqual(m.lp, undefined, mode + ': nicht mehr zurückgestellt');
  const q2 = Object.values(t.matches).filter(x => x.status === 'ready').sort(E.queueOrder);
  if (m.status === 'ready') assert.strictEqual(q2[0], m, mode + ': steht vorne');
  const other = Object.values(t.matches).find(x => x.table === tb && E.ACTIVE.includes(x.status));
  E.adminAction(t, { a: 'result', id: other.id, s0: 3, s1: 0 });
  if (!other.p.some(p => m.p.includes(p))) assert.strictEqual(m.status, 'called', mode + ': kommt an den frei gewordenen Tisch');
  assert.throws(() => E.adminAction(t, { a: 'sooner', id: other.id }), /wartet nicht/);
  play(t, rnd); count++;
  assert.strictEqual(m.status, 'done', mode + ': wird trotzdem gespielt');
}

for (let n = 4; n <= 30; n++) for (const G of [2, 3, 4]) {
  if (n < G * 2) continue;
  for (const adv of [1, 2]) {
    if (G * adv < 2) continue;
    const t = play(E.create({ mode: 'groups', players: players(n), tables: 6, race: 2, raceKo: 3, groupCfg: { groups: G, advance: adv } }, rnd), rnd);
    t.groups.forEach((g, gi) => {
      const st = E.standings(t, gi);
      assert.ok(st.complete);
      st.rows.forEach(r => assert.strictEqual(r.played, g.players.length - 1));
    });
    const qualified = new Set(Object.values(t.matches).filter(m => m.stage === 'K').flatMap(m => m.p).filter(p => p && p !== E.BYE));
    // mit Auffüllen (Standard): bis zur nächsten Feldgröße, höchstens so viele, wie es Spieler gibt
    let size = 1; while (size < G * adv) size *= 2;
    assert.strictEqual(qualified.size, Math.min(size, n), 'richtige Anzahl in der K.-o.-Runde');
    count++;
  }
}

// Kreuzspiele nach Gruppen: kein Viertelfinale zweier Spieler derselben Gruppe
{
  const t = play(E.create({ mode: 'groups', players: players(16), tables: 6, race: 2, groupCfg: { groups: 4, advance: 2 } }, rnd), rnd);
  const grp = {}; t.groups.forEach((g, gi) => g.players.forEach(p => (grp[p] = gi)));
  Object.values(t.matches).filter(m => m.label === 'Viertelfinale').forEach(m => assert.notStrictEqual(grp[m.p[0]], grp[m.p[1]]));
}

assert.throws(() => E.create({ mode: 'double', players: players(8) }), /mindestens 9/);

// 6 Gruppen à 5, 2 kommen weiter: 12 + 4 beste Dritte = Achtelfinale ohne Freilos
{
  const t = play(E.create({ mode: 'groups', players: players(30), tables: 6, race: 2, raceKo: 3, groupCfg: { groups: 6, advance: 2 } }, rnd), rnd);
  const grp = {}; t.groups.forEach((g, gi) => g.players.forEach(p => (grp[p] = gi)));
  const af = Object.values(t.matches).filter(m => m.label === 'Achtelfinale');
  assert.strictEqual(af.length, 8);
  assert.ok(af.every(m => !m.bye), 'kein Freilos');
  af.forEach(m => assert.notStrictEqual(grp[m.p[0]], grp[m.p[1]], 'nicht gleich gegen die eigene Gruppe'));
  const tables = t.groups.map((_, gi) => E.standings(t, gi).rows);
  const thirds = tables.map(r => r[2]);
  const inKo = new Set(af.flatMap(m => m.p));
  assert.strictEqual(thirds.filter(r => inKo.has(r.name)).length, 4, 'genau 4 Dritte');
  const Q = E.qualify(t);
  assert.strictEqual(Q.size, 16); assert.strictEqual(Q.extra, 4); assert.strictEqual(Q.pools[0].list.length, 6);
  // Die 4 besten Dritten sind drin (Siege, dann Differenz)
  const best = thirds.slice().sort((a, b) => b.won - a.won || b.diff - a.diff || b.rf - a.rf || a.name.localeCompare(b.name)).slice(0, 4).map(r => r.name);
  best.forEach(n => assert.ok(inKo.has(n), n + ' fehlt'));
  // Die Dritten spielen gegen Gruppensieger
  const winners = new Set(tables.map(r => r[0].name));
  af.filter(m => m.p.some(p => best.includes(p))).forEach(m => assert.ok(m.p.some(p => winners.has(p)), 'Dritter gegen Gruppensieger'));
}
// Ohne Auffüllen: 4 Freilose für die 4 besten Gruppensieger
{
  const t = play(E.create({ mode: 'groups', players: players(30), tables: 6, race: 2, raceKo: 3, groupCfg: { groups: 6, advance: 2, fill: false } }, rnd), rnd);
  const af = Object.values(t.matches).filter(m => m.label === 'Achtelfinale');
  assert.strictEqual(af.filter(m => m.bye).length, 4);
  const winners = t.groups.map((_, gi) => E.standings(t, gi).rows[0]).sort((a, b) => b.won - a.won || b.diff - a.diff || b.rf - a.rf || a.name.localeCompare(b.name));
  const byeP = af.filter(m => m.bye).map(m => m.p.find(p => p !== E.BYE));
  winners.slice(0, 4).forEach(w => assert.ok(byeP.includes(w.name), 'Freilos für ' + w.name));
}
// 5 Gruppen à 4, 2 weiter: 10 + 5 Dritte + 1 bester Vierter = 16
{
  const t = play(E.create({ mode: 'groups', players: players(20), tables: 6, race: 2, raceKo: 3, groupCfg: { groups: 5, advance: 2 } }, rnd), rnd);
  const Q = E.qualify(t);
  assert.deepStrictEqual(Q.pools.map(p => [p.place, p.take]), [[2, 5], [3, 1]]);
}

// ---------- 14.1 endlos am Tisch-Tablet ----------
{
  const t = E.create({ mode: 'ko', disc: '14.1', race: 20, players: ['A', 'B'], tables: 1 }, rnd);
  assert.strictEqual(t.race, 20);
  const m = Object.values(t.matches).find(x => x.status === 'called');
  const go = (a, x = {}) => E.tableAction(t, { a, id: m.id, table: m.table, ...x });
  go('lag', { k: 0 });
  assert.deepStrictEqual(m.st.score, [0, 0]); assert.strictEqual(m.st.active, 0); assert.ok(m.st.bp);
  assert.throws(() => go('pot', { n: 16 }), /Ungültige/);
  go('bfoul'); // Eröffnungsfehler −2, B entscheidet
  assert.deepStrictEqual(m.score, [-2, 0]); assert.ok(m.st.bf);
  assert.throws(() => go('miss'), /Erst entscheiden/);
  go('bfRe'); assert.strictEqual(m.st.active, 0); assert.ok(m.st.bp); assert.strictEqual(m.st.inn[0], 1);
  go('miss', { n: 12 }); // A: 3 Kugeln, Fehler
  assert.deepStrictEqual(m.score, [1, 0]); assert.strictEqual(m.st.active, 1); assert.strictEqual(m.st.high[0], 3);
  go('pot', { n: 1 }); // B räumt 11 ab, Neuaufbau, spielt weiter
  assert.strictEqual(m.st.table, 15); assert.strictEqual(m.st.run[1], 11); assert.strictEqual(m.st.active, 1);
  go('foul', { n: 13 }); // +2, dann Foul −1
  assert.deepStrictEqual(m.score, [1, 12]); assert.strictEqual(m.st.high[1], 13); assert.strictEqual(m.st.fouls[1], 1);
  go('undo'); assert.deepStrictEqual(m.score, [1, 11]); assert.strictEqual(m.st.active, 1);
  go('miss', { n: 13 });
  // A: drei Fouls in Folge → zusätzlich −15, neu aufbauen, A eröffnet neu
  go('foul'); go('miss'); go('foul'); go('miss'); go('foul');
  assert.deepStrictEqual(m.score, [1 - 3 - 15, 13]); assert.strictEqual(m.st.fouls[0], 0); assert.strictEqual(m.st.active, 0); assert.ok(m.st.bp);
  go('miss');
  go('pot', { n: 8 }); // B: 7 → 20 erreicht
  assert.strictEqual(m.status, 'confirm'); assert.deepStrictEqual(m.score, [-17, 20]);
  go('fix'); assert.strictEqual(m.status, 'live'); assert.deepStrictEqual(m.score, [-17, 13]);
  go('pot', { n: 5 }); assert.strictEqual(m.status, 'confirm');
  go('confirm', { k: 0 }); go('confirm', { k: 1 });
  assert.strictEqual(m.status, 'done'); assert.strictEqual(t.champion, m.p[1]);
  assert.deepStrictEqual(m.inn, [6, 4]); assert.deepStrictEqual(m.hs, [3, 13]); assert.strictEqual(m.st, null);
  // Jede Aufnahme für den 14.1-Spielbericht: [Serie +, Foulpunkte −, Summe]
  assert.deepStrictEqual(m.log, [[[0, 2, -2], [3, 0, 1], [0, 1, 0], [0, 1, -1], [0, 16, -17], [0, 0, -17]], [[13, 0, 13], [0, 0, 13], [0, 0, 13], [10, 0, 23]]]);
}
// 14.1: Der zweite Spieler (Gast) gewinnt das Ausstoßen und eröffnet
{
  const t = E.create({ mode: 'ko', disc: '14.1', race: 10, players: ['Heim', 'Gast'], tables: 1 }, rnd);
  const m = Object.values(t.matches).find(x => x.status === 'called');
  const go = (a, x = {}) => E.tableAction(t, { a, id: m.id, table: m.table, ...x });
  go('lag', { k: 1 });
  assert.strictEqual(m.breaker, 1); assert.strictEqual(m.st.active, 1); assert.ok(m.st.bp);
  go('miss', { n: 11 }); // Gast: 4 Kugeln, Fehler
  assert.deepStrictEqual(m.st.inn, [0, 1]); assert.strictEqual(m.st.active, 0);
  go('miss', { n: 9 }); // Heim: 2 Kugeln
  go('pot', { n: 3 }); // Gast: 6 → 10 erreicht
  go('confirm', { k: 0 }); go('confirm', { k: 1 });
  assert.deepStrictEqual(m.log, [[[2, 0, 2]], [[4, 0, 4], [6, 0, 10]]]);
  assert.deepStrictEqual(m.inn, [1, 2]); assert.strictEqual(m.breaker, 1);
}
// zufällige 14.1-Turniere komplett über das Tablet
function play141(t, r) {
  let guard = 0;
  while (t.stage !== 'done') {
    const m = Object.values(t.matches).find(x => E.ACTIVE.includes(x.status));
    const go = (a, x = {}) => E.tableAction(t, { a, id: m.id, table: m.table, ...x });
    if (m.status === 'called') go('lag', { k: r() < 0.5 ? 0 : 1 });
    else if (m.status === 'confirm') { go('confirm', { k: 0 }); go('confirm', { k: 1 }); }
    else {
      const x = r(), n = 1 + Math.floor(r() * 15);
      if (m.st.bf) go(r() < 0.5 ? 'bfTake' : 'bfRe');
      else if (m.st.bp && x < 0.05) go('bfoul');
      else if (x < 0.15) go('foul', r() < 0.5 ? { n } : {});
      else if (x < 0.5) go('pot', { n });
      else go('miss', { n });
      assert.ok(m.st === null || m.st.high.every((h, k) => h >= 0 && m.st.inn[k] >= 0));
    }
    assert.ok(++guard < 200000, '14.1-Turnier steckt fest');
  }
  for (const m of Object.values(t.matches).filter(x => !x.bye)) {
    assert.ok(Array.isArray(m.inn) && Array.isArray(m.hs), '14.1-Statistik am Spiel');
    [0, 1].forEach(k => {
      const L = m.log[k];
      assert.strictEqual(L.length, m.inn[k], 'eine Zeile je Aufnahme');
      assert.strictEqual(L.length ? L[L.length - 1][2] : 0, m.score[k], 'Summe der letzten Aufnahme = Endstand');
      assert.strictEqual(Math.max(0, ...L.map(e => e[0])), m.hs[k], 'Höchstserie aus den Aufnahmen');
      L.reduce((su, e) => { assert.strictEqual(su + e[0] - e[1], e[2], 'Summe stimmt'); return e[2]; }, 0);
    });
    assert.ok(m.score[m.winner] >= E.raceFor(t, m));
    assert.ok(m.hs[m.winner] >= 1);
  }
  return t;
}
for (let n = 2; n <= 12; n++) { play141(E.create({ mode: 'ko', disc: '14.1', race: 30, players: players(n), tables: 3 }, rnd), rnd); count++; }
play141(E.create({ mode: 'groups', disc: '14.1', race: 25, raceKo: 40, players: players(8), tables: 4, groupCfg: { groups: 2, advance: 2 } }, rnd), rnd); count++;

console.log('OK, ' + count + ' Turniere komplett durchgespielt (davon 12 mit 14.1)');

// Shot Clock: nur 9-/10-Ball, nur eingeschaltet, Stand wird bereinigt gespeichert
{
  assert.strictEqual(E.create({ mode: 'ko', disc: '8', clock: true, players: players(4), tables: 2 }, rnd).clock, false, 'kein Shot Clock bei 8-Ball');
  assert.strictEqual(E.create({ mode: 'ko', disc: '14.1', clock: true, players: players(4), tables: 2 }, rnd).clock, false, 'kein Shot Clock bei 14.1');
  const off = E.create({ mode: 'ko', disc: '9', players: players(4), tables: 2 }, rnd);
  const t = E.create({ mode: 'ko', disc: '10', clock: true, players: players(4), tables: 2 }, rnd);
  assert.strictEqual(t.clock, true);
  const m = Object.values(t.matches).find(x => x.status === 'called');
  E.tableAction(t, { id: m.id, table: m.table, a: 'clock', clk: { run: true, left: 30 } }); // vor dem Ausstoßen: ignoriert
  assert.ok(!m.clk);
  E.tableAction(t, { id: m.id, table: m.table, a: 'lag', k: 0 });
  E.tableAction(t, { id: m.id, table: m.table, a: 'clock', clk: { run: true, left: 9999, full: 30, ext: [1, 5], evil: 'x' } });
  assert.deepStrictEqual(Object.keys(m.clk).sort(), ['at', 'brk', 'ext', 'full', 'left', 'paused', 'pre', 'run']);
  assert.strictEqual(m.clk.left, 600); assert.deepStrictEqual(m.clk.ext, [1, 1]); assert.ok(m.clk.run);
  const m2 = Object.values(off.matches).find(x => x.status === 'called');
  E.tableAction(off, { id: m2.id, table: m2.table, a: 'lag', k: 0 });
  assert.throws(() => E.tableAction(off, { id: m2.id, table: m2.table, a: 'clock', clk: {} }), /ausgeschaltet/);
  console.log('OK, Shot Clock: nur 9-/10-Ball, nur eingeschaltet, Stand bereinigt');
}

// Selbst setzen: Paarungen der ersten Runde bzw. Gruppen wie vorgegeben
{
  const P = players(6); // 8 Plätze, 2 Freilose
  const seat = ['Spieler 6', 'Spieler 1', 'Spieler 2', null, 'Spieler 3', 'Spieler 5', null, 'Spieler 4'];
  const t = E.create({ mode: 'ko', players: P, tables: 4, seat }, rnd);
  assert.ok(t.seated);
  const r1 = Object.values(t.matches).filter(m => m.label === 'Viertelfinale').sort((a, b) => a.idx - b.idx);
  assert.deepStrictEqual(r1.map(m => m.p.map(x => (x === E.BYE ? null : x))), [['Spieler 6', 'Spieler 1'], ['Spieler 2', null], ['Spieler 3', 'Spieler 5'], [null, 'Spieler 4']]);
  assert.ok(r1[1].bye && r1[3].bye);
  play(t, rnd);
  assert.throws(() => E.create({ mode: 'ko', players: P, seat: [null, null, ...P] }, rnd), /zwei Freilose/);
  assert.throws(() => E.create({ mode: 'ko', players: P, seat: ['Spieler 1', 'Spieler 1', ...P.slice(1), null] }, rnd), /doppelt/);
  assert.throws(() => E.create({ mode: 'ko', players: P, seat: P }, rnd), /passen nicht/);
  assert.throws(() => E.create({ mode: 'ko', players: P, seat: ['X', ...P.slice(1), null, null] }, rnd), /nicht in der Spielerliste/);
  // Doppel-K.-o. bis zum Finale und bis zu den letzten 8
  for (const [mode, n] of [['double2', 5], ['double2', 8], ['double', 9], ['double', 12]]) {
    const pl = players(n), size = E.slotCount(mode, n);
    const s = Array(size).fill(null); pl.forEach((p, i) => { s[(i * 2) % size + Math.floor(i * 2 / size)] = p; });
    const d = E.create({ mode, players: pl, tables: 6, race: 2, seat: s }, rnd);
    const w1 = Object.values(d.matches).filter(m => m.label === 'Gewinnerrunde 1').sort((a, b) => a.idx - b.idx);
    assert.deepStrictEqual(w1.map(m => m.p.map(x => (x === E.BYE ? null : x))).flat(), s);
    play(d, rnd); assert.ok(pl.includes(d.champion));
  }
  // Gruppen
  const G = E.create({ mode: 'groups', players: players(8), tables: 4, race: 2, groupCfg: { groups: 2, advance: 2 }, seat: [['Spieler 1', 'Spieler 2', 'Spieler 3'], ['Spieler 4', 'Spieler 5', 'Spieler 6', 'Spieler 7', 'Spieler 8']] }, rnd);
  assert.deepStrictEqual(G.groups.map(g => g.players.length), [3, 5]);
  assert.ok(G.groups[0].players.includes('Spieler 1') && !G.groups[0].players.includes('Spieler 4'));
  play(G, rnd);
  assert.throws(() => E.create({ mode: 'groups', players: players(6), groupCfg: { groups: 2 }, seat: [['Spieler 1'], ['Spieler 2', 'Spieler 3', 'Spieler 4', 'Spieler 5', 'Spieler 6']] }, rnd), /mindestens 2/);
  assert.throws(() => E.create({ mode: 'groups', players: players(6), groupCfg: { groups: 3 }, seat: [players(3), players(6).slice(3)] }, rnd), /Zahl der Gruppen/);
  console.log('OK, Selbst setzen: K.-o., Doppel-K.-o. und Gruppen wie vorgegeben, Fehler bei Freilos-Paar und Doppelten');
}

// Doppel-K.-o. bis zu den letzten 8: Im Viertelfinale keine Wiederholung eines früheren Spiels, wenn es sich vermeiden lässt
{
  let tourn = 0, vermieden = 0;
  for (let r = 0; r < 300; r++) {
    const n = 9 + Math.floor(rnd() * 24);
    const t = play(E.create({ mode: 'double', players: players(n), tables: 6, race: 2 }, rnd), rnd);
    const qf = t.qf.map(id => t.matches[id]);
    assert.ok(t.qfPaired && qf.every(m => m.label === 'Viertelfinale'));
    const before = Object.values(t.matches).filter(m => !m.bye && m.stage !== 'K');
    const met = (a, b) => before.some(m => m.p.includes(a) && m.p.includes(b));
    const W = qf.map(m => m.p[0]), L = qf.map(m => m.p[1]);
    const reps = qf.filter(m => met(m.p[0], m.p[1])).length;
    // kleinste mögliche Zahl an Wiederholungen über alle 24 Zuordnungen
    let min = 9;
    const perm = (a, k = 0) => { if (k === 4) { min = Math.min(min, a.reduce((s, j, i) => s + (met(W[i], L[j]) ? 1 : 0), 0)); return; }
      for (let i = k; i < 4; i++) { [a[k], a[i]] = [a[i], a[k]]; perm(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } };
    perm([0, 1, 2, 3]);
    assert.strictEqual(reps, min, 'Viertelfinale: unnötige Wiederholung');
    tourn++; if (min === 0) vermieden++;
  }
  console.log(`OK, Viertelfinale ohne Wiederholung: ${vermieden} von ${tourn} Turnieren ganz ohne, sonst so wenige wie möglich`);
}

// Gruppen → K.-o.: Auch hier im Viertelfinale niemand gegen einen früheren Gegner (z. B. aus der eigenen Gruppe)
{
  let tourn = 0, ohne = 0;
  const cfgs = [[8, 2, 4], [6, 2, 4, 1], [4, 2, 5], [4, 4, 5], [8, 2, 5], [4, 3, 6, 1], [2, 4, 5]];
  for (let r = 0; r < 200; r++) {
    const [G, adv, per, fill] = cfgs[r % cfgs.length];
    const t = play(E.create({ mode: 'groups', players: players(G * per), tables: 8, race: 2, raceKo: 2, groupCfg: { groups: G, advance: adv, fill: !!fill } }, rnd), rnd);
    const qf = Object.values(t.matches).filter(m => m.label === 'Viertelfinale' && !m.bye);
    if (!t.qf) continue;
    const before = Object.values(t.matches).filter(m => !m.bye && m.label !== 'Viertelfinale' && m.status === 'done' && (m.stage === 'G' || m.prio < t.matches[t.qf[0]].prio));
    const met = (a, b) => before.some(m => m.p.includes(a) && m.p.includes(b));
    const reps = qf.filter(m => met(m.p[0], m.p[1])).length;
    const N = t.qf.flatMap(id => t.matches[id].p);
    let min = 9; const used = [], cur = [];
    const go = () => { if (cur.length === N.length) { let s = 0; for (let i = 0; i < cur.length; i += 2) s += met(N[cur[i]], N[cur[i + 1]]) ? 1 : 0; min = Math.min(min, s); return; }
      for (let i = 0; i < N.length; i++) { if (used[i] || (cur.length % 2 && i < cur[cur.length - 1])) continue; used[i] = 1; cur.push(i); go(); cur.pop(); used[i] = 0; } };
    go();
    assert.strictEqual(reps, min, 'Gruppen: unnötige Wiederholung im Viertelfinale');
    tourn++; if (reps === 0) ohne++;
  }
  console.log(`OK, Gruppen: Viertelfinale ohne Wiederholung in ${ohne} von ${tourn} Turnieren, sonst so wenige wie möglich`);
}

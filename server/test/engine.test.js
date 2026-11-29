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
    E.tableAction(t, { a: 'lag', id: m.id, table: m.table, k: 0 });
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
    assert.strictEqual(qualified.size, G * adv, 'richtige Anzahl in der K.-o.-Runde');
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
console.log('OK, ' + count + ' Turniere komplett durchgespielt');

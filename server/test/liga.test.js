'use strict';
// Spielt einen kompletten Ligaspieltag durch: Aufstellung, Tische, 14.1 und Racks, Wertung.
const assert = require('node:assert');
const E = require('../src/engine');
const LG = require('../src/liga');

const state = {};
const L = LG.init(state);
assert.strictEqual(L.teams.length, 5);
assert.strictEqual(L.fixtures.length, 44);

// Bezirksliga-Heimspiel (Ziele 50 / 4 / 5 / 4)
const f = L.fixtures.find(x => x.team === 'g5' && !x.result);
const d = LG.start(L, f.fid || f.id);
const ms = () => LG.list(d);
assert.deepStrictEqual(ms().map(m => m.disc), ['14.1', '8', '9', '10', '14.1', '8', '10', '9']);
assert.deepStrictEqual(ms().map(m => m.race), [50, 4, 5, 4, 50, 4, 4, 5]);

assert.throws(() => LG.lineup(L, f.id, 2, []), /erst aufgestellt, wenn der 1\./);
const r1 = [
  { home: 'Anna A', away: 'Gast 1', table: 1 },
  { home: 'Bernd B', away: 'Gast 2', table: 2 },
  { home: 'Clara C', away: 'Gast 3', table: 3 },
  { home: 'Dirk D', away: 'Gast 4', table: 3 }, // gleicher Tisch: wartet, bis Tisch 3 frei ist
];
LG.lineup(L, f.id, 1, r1);
assert.throws(() => LG.lineup(L, f.id, 1, r1), /schon aufgestellt/);

const busyElsewhere = [2]; // Tisch 2 ist z. B. durch ein Turnier belegt
LG.assign(d, busyElsewhere);
assert.deepStrictEqual(ms().slice(0, 4).map(m => m.status), ['called', 'ready', 'called', 'ready']);

function play(m, winner) {
  const tb = m.table;
  E.tableAction(d, { a: 'lag', id: m.id, table: tb, k: 0 });
  if (m.disc === '14.1') {
    if (m.st.active !== winner) E.tableAction(d, { a: 'swap', id: m.id, table: tb });
    let guard = 0;
    while (m.status === 'live' && guard++ < 20) E.tableAction(d, { a: 'pot', id: m.id, table: tb, n: 1 }); // je 14 Bälle
  } else {
    for (let i = 0; i < m.race; i++) E.tableAction(d, { a: 'rack', id: m.id, table: tb, k: winner, d: 1 });
  }
  assert.strictEqual(m.status, 'confirm');
  E.tableAction(d, { a: 'confirm', id: m.id, table: tb, k: 0 });
  E.tableAction(d, { a: 'confirm', id: m.id, table: tb, k: 1 });
  assert.strictEqual(m.status, 'done');
  LG.update(d);
  LG.assign(d, []);
}

play(ms()[0], 0); // 14.1 Heim
assert.ok(ms()[0].inn && ms()[0].hs, '14.1-Statistik bleibt');
play(ms()[2], 1); // 9-Ball Gast, danach kommt Partie 4 auf Tisch 3
assert.strictEqual(ms()[3].status, 'called');
assert.strictEqual(ms()[3].table, 3);
assert.strictEqual(ms()[1].status, 'called', 'Tisch 2 ist jetzt frei (nichts mehr belegt)');
play(ms()[1], 0);
play(ms()[3], 0);
assert.strictEqual(d.stage, 'lineup', 'nach dem 1. Durchgang wird der 2. aufgestellt');

// Gleiche Disziplin zweimal: Anna hat schon 14.1 gespielt
assert.throws(() => LG.lineup(L, f.id, 2, [
  { home: 'Anna A', away: 'Gast 2', table: 1 }, { home: 'Clara C', away: 'Gast 1', table: 2 },
  { home: 'Bernd B', away: 'Gast 4', table: 3 }, { home: 'Dirk D', away: 'Gast 3', table: 4 }]), /Anna A hat 14.1 endlos schon/);
LG.lineup(L, f.id, 2, [
  { home: 'Bernd B', away: 'Gast 2', table: 1 }, { home: 'Clara C', away: 'Gast 1', table: 2 },
  { home: 'Anna A', away: 'Gast 3', table: 4 }, { home: 'Dirk D', away: 'Gast 4', table: 5 }]);
LG.assign(d, []);
ms().slice(4).forEach((m, i) => play(m, i === 0 ? 1 : 0));
assert.strictEqual(d.stage, 'done');
const t = LG.totals(d);
assert.deepStrictEqual(t.pkt, [6, 2]);
// Spiele nur aus 8/9/10-Ball: Heim 4+4+5+4+4 = 21? (siehe Rennen) – hier nachrechnen
const exp = ms().filter(m => m.disc !== '14.1').reduce((a, m) => [a[0] + m.score[0], a[1] + m.score[1]], [0, 0]);
assert.deepStrictEqual(t.sp, exp);
console.log('OK, Ligaspieltag komplett durchgespielt:', t.pkt.join(':'), 'Punkte,', t.sp.join(':'), 'Spiele');

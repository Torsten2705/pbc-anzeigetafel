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

// opener: wer das Ausstoßen gewinnt (0 = Heim, 1 = Gast) – darf an der Seite nichts ändern
let nPlay = 0;
function play(m, winner, opener = nPlay++ % 2) {
  const tb = m.table, names = m.p.slice();
  E.tableAction(d, { a: 'lag', id: m.id, table: tb, k: opener });
  assert.strictEqual(m.breaker, opener);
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
  // Heim bleibt Heim: Namen nicht vertauscht, Sieger auf der richtigen Seite, Punkte auf der Siegerseite
  assert.deepStrictEqual(m.p, names, 'Seiten bleiben, egal wer eröffnet');
  assert.strictEqual(m.winner, winner, `Sieger auf der ${winner ? 'Gast' : 'Heim'}seite (Eröffnung ${opener ? 'Gast' : 'Heim'})`);
  assert.ok(m.score[winner] > m.score[1 - winner]);
  if (m.disc === '14.1') assert.strictEqual(m.log[winner][m.log[winner].length - 1][2], m.score[winner], 'Bogen: Siegerspalte = Siegerseite');
  LG.update(d);
  LG.assign(d, []);
}

play(ms()[0], 0, 1); // 14.1: Gast eröffnet, Heim gewinnt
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
ms().slice(4).forEach((m, i) => play(m, i === 0 ? 1 : 0, i === 0 ? 0 : 1)); // u. a. 14.1: Heim eröffnet, Gast gewinnt
assert.strictEqual(d.stage, 'done');
const t = LG.totals(d);
assert.deepStrictEqual(t.pkt, [6, 2]);
// Punkte je Seite nachgezählt: Heim = Partien, die der Heimspieler gewonnen hat
assert.deepStrictEqual(t.pkt, [ms().filter(m => m.winner === 0).length, ms().filter(m => m.winner === 1).length]);
assert.ok(ms().some(m => m.breaker === 1 && m.winner === 0) && ms().some(m => m.breaker === 0 && m.winner === 1), 'beide Fälle geprüft');
// Spiele nur aus 8/9/10-Ball: Heim 4+4+5+4+4 = 21? (siehe Rennen) – hier nachrechnen
const exp = ms().filter(m => m.disc !== '14.1').reduce((a, m) => [a[0] + m.score[0], a[1] + m.score[1]], [0, 0]);
assert.deepStrictEqual(t.sp, exp);
console.log('OK, Ligaspieltag komplett durchgespielt:', t.pkt.join(':'), 'Punkte,', t.sp.join(':'), 'Spiele');

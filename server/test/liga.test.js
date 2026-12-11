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
assert.strictEqual(d.brk, 'winner', 'HPBV-Liga: Winnerbreak (Sportprogramm 1.2)');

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

// --- Mannschaft zu dritt (STO HPBV 2.2.8, 2.2.13.1, Sportprogramm 1.3 f) ---
{
  const res = (dd, i, s0, s1) => LG.admin(state, { a: 'ligaResult', id: LG.list(dd)[i].id, s0, s1 });
  const rows = n => [0, 1, 2, 3].map(i => ({ home: `H${n}${i}`, away: `G${n}${i}`, table: i + 1 }));
  const finish = (dd, round) => LG.list(dd).filter(m => m.round === round && !m.forfeit).forEach(m => res(dd, m.idx, m.race, 0));
  const fx = team => L.fixtures.find(x => x.team === team && !x.result && !L.days[x.id]);

  // 1) Gast nur zu dritt (Landesliga): Partie 4 und 8 spiellos für Heim, auch ohne Namen/Tisch
  const f1 = fx('g3'), d1 = LG.start(L, f1.id);
  const r = rows(1); r[3] = { home: '', away: '', table: '' };
  LG.lineup(L, f1.id, 1, r, [false, true]);
  let m4 = LG.list(d1)[3], m8 = LG.list(d1)[7];
  assert.ok(m4.forfeit && m8.forfeit && m4.status === 'done' && m8.status === 'done', 'beide letzten Partien gestrichen');
  assert.strictEqual(m4.winner, 0); assert.strictEqual(m8.winner, 0);
  assert.deepStrictEqual(m4.score, [m4.race, 0], 'spiellos gewonnen mit vollem Ziel');
  finish(d1, 1); assert.strictEqual(d1.stage, 'lineup');
  const r2 = rows(2); r2[3] = { home: '', away: '', table: '' };
  LG.lineup(L, f1.id, 2, r2); finish(d1, 2);
  assert.strictEqual(d1.stage, 'done');
  assert.deepStrictEqual(LG.totals(d1).pkt, [8, 0]);
  assert.strictEqual(f1.result, '8:0');

  // 2) Beide zu dritt: je eine Partie für jede Mannschaft (Hinrunde Heim, Rückrunde Gast)
  const f2 = fx('g4'), d2 = LG.start(L, f2.id);
  LG.lineup(L, f2.id, 1, rows(3), [true, true]);
  assert.strictEqual(LG.list(d2)[3].winner, 0); assert.strictEqual(LG.list(d2)[7].winner, 1);
  finish(d2, 1); LG.lineup(L, f2.id, 2, rows(4)); finish(d2, 2);
  assert.deepStrictEqual(LG.totals(d2).pkt, [7, 1]);

  // 3) 4. Spieler kommt nicht (Karenzzeit): Partie 4 wartet noch, dann „Gast nur zu dritt“
  const f3 = fx('g2'), d3 = LG.start(L, f3.id);
  LG.lineup(L, f3.id, 1, [{ home: 'A', away: 'B', table: 1 }, { home: 'C', away: 'D', table: 2 }, { home: 'E', away: 'F', table: 3 }, { home: 'G', away: 'X', table: 1 }]);
  LG.assign(d3, []);
  assert.strictEqual(LG.list(d3)[3].status, 'ready');
  LG.admin(state, { a: 'ligaShort', fid: f3.id, side: 1 });
  assert.ok(LG.list(d3)[3].forfeit && LG.list(d3)[7].forfeit);
  assert.strictEqual(LG.list(d3)[3].winner, 0);
  assert.strictEqual(LG.list(d3)[3].p[1], '— (zu dritt)');
  // Läuft die Partie schon, geht es nicht
  const f3b = fx('g2'), d3b = LG.start(L, f3b.id);
  LG.lineup(L, f3b.id, 1, rows(5)); LG.assign(d3b, []);
  assert.throws(() => LG.admin(state, { a: 'ligaShort', fid: f3b.id, side: 0 }), /läuft gerade/);

  // 4) Oberliga: zu dritt nicht erlaubt
  const f4 = fx('g1'), d4 = LG.start(L, f4.id);
  assert.throws(() => LG.lineup(L, f4.id, 1, rows(6), [true, false]), /Oberliga/);
  assert.throws(() => LG.admin(state, { a: 'ligaShort', fid: f4.id, side: 1 }), /Oberliga/);
  void d4;
  console.log('OK, Mannschaft zu dritt: gestrichen/spiellos, beide zu dritt 1:1, 4. Spieler fehlt, Oberliga gesperrt');
}

// Verdeckte Aufstellung: Heim zuerst, Namen gehen an niemanden, bis der Gast eingetragen hat
{
  const st = {}, L2 = LG.init(st);
  const f = L2.fixtures.find(x => x.team === 'g3' && !x.result), d = LG.start(L2, f.id);
  const home = ['Anna A', 'Ben B', 'Carla C', 'David D'].map((h, i) => ({ home: h, table: i + 1 }));
  assert.throws(() => LG.admin(st, { a: 'ligaLineup', fid: f.id, round: 1, rows: home.map((r, i) => ({ away: 'G' + i })) }), /Zuerst stellt die Heimmannschaft auf/);
  assert.throws(() => LG.admin(st, { a: 'ligaLineupHome', fid: f.id, round: 1, rows: home.map((r, i) => (i ? r : { home: '', table: 1 })) }), /Heimspieler/);
  LG.admin(st, { a: 'ligaLineupHome', fid: f.id, round: 1, rows: home });
  assert.throws(() => LG.admin(st, { a: 'ligaLineupHome', fid: f.id, round: 1, rows: home }), /schon aufgestellt/);
  const pub = JSON.stringify(LG.publicView(L2));
  assert.ok(!/Anna A|Ben B|Carla C|David D/.test(pub), 'Heimnamen nicht öffentlich');
  assert.deepStrictEqual(LG.publicView(L2).days[f.id].hidden, { round: 1, tables: [1, 2, 3, 4] });
  assert.ok(L2.days[f.id].hidden.rows[0].home === 'Anna A', 'auf dem Server gespeichert');
  // Gast fehlt noch ein Name → Fehler, nichts aufgedeckt
  assert.throws(() => LG.admin(st, { a: 'ligaLineup', fid: f.id, round: 1, rows: [{ away: 'G1' }, { away: 'G2' }, { away: 'G3' }, { away: '' }] }), /beide Spieler/);
  assert.ok(L2.days[f.id].hidden, 'bleibt verdeckt');
  // Heim neu aufstellen löscht die verdeckte Aufstellung
  LG.admin(st, { a: 'ligaLineupHomeReset', fid: f.id });
  assert.ok(!L2.days[f.id].hidden);
  LG.admin(st, { a: 'ligaLineupHome', fid: f.id, round: 1, rows: home });
  LG.admin(st, { a: 'ligaLineup', fid: f.id, round: 1, rows: [{ away: 'G1', table: 6 }, { away: 'G2' }, { away: 'G3' }, { away: 'G4' }] });
  assert.ok(!L2.days[f.id].hidden);
  assert.deepStrictEqual(LG.list(d).slice(0, 4).map(m => m.p), [['Anna A', 'G1'], ['Ben B', 'G2'], ['Carla C', 'G3'], ['David D', 'G4']]);
  assert.deepStrictEqual(LG.list(d).slice(0, 4).map(m => m.want), [1, 2, 3, 4], 'Tische vom Heim');
  assert.strictEqual(LG.publicView(L2), L2, 'nichts mehr verdeckt');
  console.log('OK, verdeckte Aufstellung: Heim zuerst, Namen erst nach dem Gast sichtbar');
}

'use strict';
// Turnierkasse: Preisgeld 40/30/15/15 voll ausgeschüttet, 2 € je Spieler in den Jackpot,
// je volle 50 € ein Jackpot-Spieler, geknackt → nächster Jackpot 50 € (vom Verein).
const assert = require('node:assert');
const KA = require('../src/kasse');

// Preisgeld: Summe = Topf, Rest (Cent) an Platz 1
for (const pool of [0, 13, 169, 170, 171, 182, 260, 999.5]) {
  const p = KA.prizes(pool, true);
  assert.strictEqual(Math.round(p.reduce((a, b) => a + b, 0) * 100) / 100, pool, 'Summe ' + pool);
  assert.ok(p[0] >= p[1] && p[1] >= p[2] && p[2] === p[3], 'Reihenfolge ' + pool);
}
assert.deepStrictEqual(KA.prizes(169, true), [69, 50, 25, 25]);
assert.deepStrictEqual(KA.prizes(200, false), [80, 60, 30, 30]);

const names = ['Anna Probe', 'Ben Test', 'Carla Muster', 'Dirk Beispiel', 'Eva Demo', 'Finn Probe', 'Gina Test', 'Hugo Muster', 'Ida Beispiel', 'Jan Demo', 'Kim Probe', 'Lea Test', 'Max Muster', 'Nina Beispiel', 'Olaf Demo', '__FREILOS__'];
const state = { current: { id: 't1', name: 'Testturnier', players: names.slice() } };
const act = (a, x = {}, boss = false) => KA.action(state, Object.assign({ a }, x), boss, () => 0.42);

let v = act('kasse');
assert.strictEqual(v.jackpot.amount, KA.START);
assert.strictEqual(v.players.length, 15, 'Freilos zählt nicht');
assert.strictEqual(v.calc.n, 0);
assert.throws(() => act('kasseDraw'), /niemand hat bezahlt/);

names.slice(0, 13).forEach(n => act('kassePaid', { name: n, paid: true }));
assert.throws(() => act('kassePaid', { name: 'Fremder', paid: true }), /gibt es im Turnier nicht/);
v = act('kasse');
assert.strictEqual(v.calc.income, 195);
assert.strictEqual(v.calc.toJp, 26);
assert.strictEqual(v.calc.pool, 169, '13 € je Spieler voll ausgespielt');
assert.deepStrictEqual(v.calc.prizes, [69, 50, 25, 25]);
assert.strictEqual(v.calc.total, 326);
assert.strictEqual(v.calc.draws, 6);

// Alle bezahlt / keiner
assert.strictEqual(act('kasseAllPaid', { paid: true }).calc.n, 15);
assert.strictEqual(act('kasseAllPaid', { paid: false }).calc.n, 0);
names.slice(0, 13).forEach(n => act('kassePaid', { name: n, paid: true }));

// Jackpot-Stand nur der Admin
assert.throws(() => act('kasseJackpotSet', { amount: 100 }), /nur der Admin/);

// Auslosen: 6 verschiedene, nur bezahlte
v = act('kasseDraw');
const d = v.kasse.draw;
assert.strictEqual(d.names.length, 6);
assert.strictEqual(new Set(d.names).size, 6);
assert.ok(d.names.every(n => names.slice(0, 13).includes(n)));
assert.throws(() => act('kasseFee', { fee: 20, jp: 2 }), /nicht mehr ändern/);
// Häkchen danach ändern den Jackpot dieses Turniers nicht mehr
act('kassePaid', { name: names[13], paid: true });
assert.strictEqual(act('kasse').calc.total, 326);
act('kassePaid', { name: names[13], paid: false });

// Nicht geknackt → nächster Stand 326
assert.throws(() => act('kasseResult', { cracked: true, winner: 'Olaf Demo' }), /gezogenen Spieler/);
v = act('kasseResult', { cracked: false });
assert.strictEqual(v.jackpot.amount, 326);
assert.strictEqual(v.jackpot.log[0].cracked, false);
assert.throws(() => act('kasseDraw'), /schon abgeschlossen/);
// Rückgängig, dann geknackt → 50
v = act('kasseResultUndo');
assert.strictEqual(v.jackpot.amount, 300);
assert.strictEqual(v.jackpot.log.length, 0);
v = act('kasseResult', { cracked: true, winner: d.names[2] });
assert.strictEqual(v.jackpot.amount, KA.RESTART);
assert.strictEqual(v.jackpot.log[0].winner, d.names[2]);
assert.strictEqual(v.jackpot.log[0].total, 326);

// Nächstes Turnier beginnt mit 50 €; unter 50 € niemand gezogen
state.current = { id: 't2', name: 'Nächstes', players: names.slice(0, 4) };
names.slice(0, 4).forEach(n => act('kassePaid', { name: n, paid: true }));
v = act('kasse');
assert.strictEqual(v.calc.before, 50);
assert.strictEqual(v.calc.total, 58);
assert.strictEqual(v.calc.draws, 1);
assert.strictEqual(v.calc.pool, 52);
// Admin korrigiert den Stand
assert.strictEqual(act('kasseJackpotSet', { amount: 40 }, true).jackpot.amount, 40);
assert.strictEqual(act('kasse').calc.draws, 0);
assert.throws(() => act('kasseDraw'), /weniger als 50/);
assert.throws(() => act('kasseGibtsNicht'), /Unbekannte Aktion/);

// Öffentlich ohne Kasse
const pub = KA.publicTournament(state.current);
assert.ok(!('kasse' in pub) && 'kasse' in state.current);
// Vor dem Turnier: Liste führen, abhaken, beim Auslosen übernehmen
const s2 = { jackpot: { amount: 120, log: [] } };
const pre = (a, x = {}) => KA.action(s2, Object.assign({ a }, x), false, () => 0.3);
v = pre('kasse');
assert.strictEqual(v.pre, true);
assert.strictEqual(v.players.length, 0);
v = pre('kasseNames', { names: ['Anna Probe', 'Ben Test', ' anna probe ', '__FREILOS__', 'Carla Muster'] });
assert.deepStrictEqual(v.players, ['Anna Probe', 'Ben Test', 'Carla Muster'], 'doppelt und Freilos raus');
pre('kasseNames', { names: ['Dirk Beispiel'] });
pre('kassePaid', { name: 'Anna Probe', paid: true });
pre('kassePaid', { name: 'Dirk Beispiel', paid: true });
pre('kassePaid', { name: 'Carla Muster', paid: true });
v = pre('kasseNameDel', { name: 'Carla Muster' });
assert.strictEqual(v.calc.n, 2, 'gestrichen = nicht mehr bezahlt');
assert.strictEqual(v.calc.total, 124, 'Vorschau Jackpot');
assert.throws(() => pre('kasseDraw'), /wenn das Turnier ausgelost ist/);
assert.throws(() => pre('kassePaid', { name: 'Fremder', paid: true }), /gibt es im Turnier nicht/);
pre('kasseFee', { fee: 20, jp: 2 });
// Auslosen mit den Bezahlten (+ einem Nachzügler ohne Häkchen)
s2.current = { id: 't9', name: 'Neu', players: ['Anna Probe', 'Dirk Beispiel', 'Eva Demo'] };
KA.attach(s2, s2.current);
assert.ok(!s2.kasseNext, 'Liste verbraucht');
v = pre('kasse');
assert.strictEqual(v.pre, false);
assert.deepStrictEqual(v.kasse.paid, { 'Anna Probe': true, 'Dirk Beispiel': true });
assert.strictEqual(v.kasse.fee, 20);
assert.strictEqual(v.calc.pool, 36);
assert.throws(() => pre('kasseNames', { names: ['X Y'] }), /schon ausgelost/);
// Turnier ohne Kassenliste vorher: Standard 15/2
const s3 = { current: { id: 'x', players: ['A B'] } };
KA.attach(s3, s3.current);
assert.strictEqual(KA.action(s3, { a: 'kasse' }, false).kasse.fee, 15);

console.log('OK, Kasse: Preisgeld, Jackpot, Auslosung, geknackt/nicht geknackt, Rückgängig.');

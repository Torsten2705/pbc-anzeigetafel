'use strict';
// Vereinsstatistik: Spielerliste, Ergebnisse von der Tafel, Code-Schutz, eigene Datei
const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const VEREIN = require('../src/verein');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pbc-verein-'));
const V = VEREIN.create(dir);
assert.ok(fs.existsSync(path.join(dir, 'verein.json')), 'eigene Datei');
const view = V.admin({ a: 'vereinGet' });
assert.match(view.code, /^[A-HJ-NP-Z2-9]{6}$/);
assert.ok(V.codeOk(view.code.toLowerCase()), 'Code ohne Groß/klein');
assert.ok(!V.codeOk('FALSCH'));
V.admin({ a: 'vereinAdd', names: 'Max Müller\nPeter Schmidt, Anna Becker\nx' });
const ms = V.players().members;
assert.deepStrictEqual(ms.map(m => m.name), ['Anna Becker', 'Max Müller', 'Peter Schmidt']);
const id = n => ms.find(m => m.name === n).id;
const max = id('Max Müller'), peter = id('Peter Schmidt');

let n = 0; const gid = () => 'test-' + (++n) + '-abc';
// 12 Spiele gegen Peter, 3 gewonnen
for (let i = 0; i < 12; i++) V.addGame({ gid: gid(), game: '9', p: [max, peter], score: i < 3 ? [5, 2] : [3, 5], target: [5, 5], winner: i < 3 ? 0 : 1 });
// doppelt gesendet zählt einmal
const g1 = gid(); V.addGame({ gid: g1, game: '8', p: [peter, max], score: [4, 1], target: [4, 4], winner: 0 });
assert.strictEqual(V.addGame({ gid: g1, game: '8', p: [peter, max], score: [4, 1], target: [4, 4], winner: 0 }).dup, true);
// zurückgenommen (an der Tafel „Letzten Punkt zurück“)
V.addGame({ gid: g1, del: true });
// 14.1 Training allein
V.addGame({ gid: gid(), game: '14.1', solo: true, p: [max], score: [100], target: [100], inn: [31], hs: [22], winner: 0 });
assert.throws(() => V.addGame({ gid: gid(), game: '9', solo: true, p: [max], score: [5], target: [5], winner: 0 }), /nur bei 14.1/);
assert.throws(() => V.addGame({ gid: gid(), game: '9', p: [max, 'unbekannt'], score: [5, 1], target: [5, 5], winner: 0 }), /Vereinsliste/);
assert.throws(() => V.addGame({ gid: gid(), game: '9', p: [max, max], score: [5, 1], target: [5, 5], winner: 0 }), /Vereinsliste/);
assert.throws(() => V.addGame({ gid: gid(), game: '14.1', solo: true, p: [max], score: [100], target: [100], inn: [-3], hs: [2] }), /Ungültige/);
assert.throws(() => V.addGame({ gid: 'x', game: '9' }), /Spielkennung/);
const S = V.stats();
assert.strictEqual(S.games.length, 13);
const vsPeter = S.games.filter(g => !g.solo && g.p.includes(peter) && g.p.includes(max));
assert.strictEqual(vsPeter.length, 12);
assert.strictEqual(vsPeter.filter(g => g.winner === g.p.indexOf(max)).length, 3, '3 Siege gegen Peter');
// Entfernen: aus der Auswahl weg, Spiele bleiben
V.admin({ a: 'vereinRemove', id: peter });
assert.ok(!V.players().members.some(m => m.id === peter));
assert.strictEqual(V.stats().games.length, 13);
assert.throws(() => V.addGame({ gid: gid(), game: '9', p: [max, peter], score: [5, 1], target: [5, 5], winner: 0 }), /Vereinsliste/);
V.admin({ a: 'vereinRename', id: max, name: 'Max Müller-Lang' });
assert.strictEqual(V.stats().members.find(m => m.id === max).name, 'Max Müller-Lang');
const old = view.code; V.admin({ a: 'vereinCode' }); assert.ok(!V.codeOk(old), 'neuer Code');
V.saveNow();
const again = VEREIN.create(dir);
assert.strictEqual(again.stats().games.length, 13, 'bleibt nach Neustart');
// Selbst eintragen am Tablet
const sa = V.selfAdd('Lena  Neu', { src: 'Tisch 1' });
assert.ok(sa.added && sa.member.name === 'Lena Neu');
assert.strictEqual(V.selfAdd('LENA NEU').added, false);
assert.throws(() => V.selfAdd('Lena'), /Vor- und Nachname/);
assert.throws(() => V.selfAdd('<script> x'), /Vor- und Nachname/);
assert.strictEqual(V.admin({ a: 'vereinGet' }).fresh.length, 1);
V.admin({ a: 'vereinRemove', id: sa.member.id });
assert.throws(() => V.selfAdd('Lena Neu'), /entfernt/, 'vom Vorstand entfernt kommt nicht per Tablet zurück');
console.log('OK, Vereinsstatistik: Liste, 12 Spiele gegen Peter (3 Siege), Training, Code');

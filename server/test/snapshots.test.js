'use strict';
// Minutensicherung: nur bei Änderungen, die letzten 10 je Turnier/Spieltag, Zurückholen, Rettung beim Start
const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const E = require('../src/engine');
const LG = require('../src/liga');
const SNAP = require('../src/snapshots');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pbc-snap-'));
const S = SNAP.create(dir);
const state = { current: E.create({ mode: 'ko', disc: '14.1', race: 30, players: ['A', 'B'], tables: 1 }), archive: [], signups: [] };
LG.init(state);
const t = state.current, m = Object.values(t.matches).find(x => x.status === 'called');
const go = (a, x = {}) => E.tableAction(t, { a, id: m.id, table: m.table, ...x });

assert.strictEqual(S.tick(state), 1, 'erste Sicherung');
assert.strictEqual(S.tick(state), 0, 'ohne Änderung keine neue Sicherung');
go('lag', { k: 0 });
for (let i = 0; i < 14; i++) { go('miss', { n: 14 - (i % 3) }); assert.strictEqual(S.tick(state), 1); }
const files = fs.readdirSync(path.join(S.dir, t.id)).filter(f => f.endsWith('.json'));
assert.strictEqual(files.length, 10, 'nur die letzten 10 bleiben');

// Liste und Zurückholen: nur das Turnier, der jetzige Stand wird vorher gesichert
const list = S.list(state);
assert.strictEqual(list.length, 1); assert.strictEqual(list[0].id, t.id); assert.strictEqual(list[0].items.length, 10);
const old = list[0].items[9];
const innBefore = state.current.matches[m.id].st.inn.slice();
state.signups.push({ id: 'x' });
S.restore(state, t.id, old.ts);
assert.ok(state.current.matches[m.id].st.inn[0] + state.current.matches[m.id].st.inn[1] < innBefore[0] + innBefore[1], 'älterer Stand ist zurück');
assert.strictEqual(state.signups.length, 1, 'Anmeldungen bleiben unberührt');
assert.strictEqual(S.list(state)[0].items.length, 10);
// mehrmals hintereinander zurückholen ohne Änderung: keine doppelten Sicherungen
const before = S.list(state)[0].items.map(i => i.ts).join();
S.restore(state, t.id, old.ts); S.restore(state, t.id, old.ts);
assert.strictEqual(S.list(state)[0].items.map(i => i.ts).join(), before, 'Zurückholen ohne Änderung legt keine neue Sicherung an');
assert.throws(() => S.restore(state, t.id, '123'), /nicht gefunden/);
assert.throws(() => S.restore(state, '../etc', Date.now()), /läuft nicht|nicht gefunden/);

// Ligaspieltag wird ebenfalls gesichert
const fid = state.liga.fixtures[0].id;
LG.start(state.liga, fid);
assert.ok(S.tick(state) >= 1);
assert.ok(S.list(state).some(x => x.kind === 'liga'), 'Spieltag in der Liste');

// Hauptdatei kaputt: neuer Stand, Turnier und Spieltag aus der Sicherung
const fresh = { current: null, archive: [], signups: [] }; LG.init(fresh);
const got = SNAP.create(dir).recover(fresh);
assert.strictEqual(got.length, 2, JSON.stringify(got));
assert.strictEqual(fresh.current.id, t.id);
assert.ok(fresh.liga.days[fid], 'Spieltag zurück');
console.log('OK, Sicherungen: 10 je Turnier/Spieltag, Zurückholen und Rettung beim Start');

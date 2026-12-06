'use strict';
// Mannschaftspässe aus VeVeTo: Gast über die Begegnung finden (andere Schreibweise), Liste und Passnummer
const assert = require('node:assert');
const VV = require('../src/veveto');
const LG = require('../src/liga');

const MATCHES = { data: [
  { date: '03.10.2026 16:00', home_team: 'PBC Gelnhausen 1', home_team_id: 625, guest_team: 'Billardverein Kahl a. Main e.V. 2', guest_team_id: 901 },
  { date: '10.10.2026 16:00', home_team: 'SG Johannesberg 2', home_team_id: 700, guest_team: 'PBC Gelnhausen 1', guest_team_id: 625 },
] };
const PASS = { 625: [{ first_name: 'Anna', last_name: 'Albers', hpbv_pass_number: 11111 }, { first_name: 'Ben ', last_name: 'Brandt', hpbv_pass_number: 22222 }],
  901: [{ first_name: 'Carla', last_name: 'Conrad', hpbv_pass_number: 33333 }] };
const calls = [];
const fetchFn = async url => { calls.push(url);
  const m = /team\/(\d+)\/pass/.exec(url);
  const body = m ? { data: PASS[m[1]] || [] } : /leg\/1\//.test(url) ? MATCHES : { data: [] };
  return { ok: true, json: async () => body };
};

(async () => {
  const L = { veveto: { saison: 9, staffel: { 'Oberliga 41': 67 } }, days: {
    a: { stage: 'lineup', home: 'PBC Gelnhausen 1', away: 'BV Kahl a. Main 2', date: '2026-10-03', liga: 'Oberliga 41' } } };
  const done = [];
  await new Promise(res => { const v = VV.create({ fetchFn, onChange: n => { done.push(n); if (done.length === 2) res(); }, log: m => assert.fail(m) }); v.need(L); });
  assert.deepStrictEqual(L.pass['PBC Gelnhausen 1'].list, [{ name: 'Anna Albers', nr: 11111 }, { name: 'Ben Brandt', nr: 22222 }]);
  assert.deepStrictEqual(L.pass['BV Kahl a. Main 2'].list, [{ name: 'Carla Conrad', nr: 33333 }], 'Gast trotz anderer Schreibweise gefunden');
  assert.strictEqual(calls.filter(u => /matches/.test(u)).length, 2, 'Spielplan der Staffel nur einmal geholt');
  assert.strictEqual(LG.passNr(L, 'PBC Gelnhausen 1', 'ben  BRANDT'), 22222);
  assert.strictEqual(LG.passNr(L, 'PBC Gelnhausen 1', 'Ersatz Mann'), null);
  // Frisch geladen: kein zweiter Abruf; ausgeschaltet (fetchFn null): nichts
  const n = calls.length; VV.create({ fetchFn }).need(L); VV.create({ fetchFn: null }).need(L);
  await new Promise(r => setTimeout(r, 20)); assert.strictEqual(calls.length, n);

  // Aufstellung übernimmt die Passnummern (Ersatzspieler ohne Nummer)
  const state = { liga: {} }; LG.init(state); const SL = state.liga;
  const f = SL.fixtures[0]; LG.start(SL, f.id); const d = SL.days[f.id];
  SL.pass = { [d.home]: { at: Date.now(), list: [{ name: 'Anna Albers', nr: 11111 }] }, [d.away]: { at: Date.now(), list: [{ name: 'Carla Conrad', nr: 33333 }] } };
  LG.lineup(SL, f.id, 1, [['Anna Albers', 'Carla Conrad'], ['Ben Brandt', 'Dora Dahl'], ['Ersatz Eins', 'Emil Eck'], ['Finn Falk', 'Gina Gross']].map(([home, away], i) => ({ home, away, table: i + 1 })));
  const m1 = Object.values(d.matches).find(m => m.idx === 0), m2 = Object.values(d.matches).find(m => m.idx === 1);
  assert.deepStrictEqual(m1.pn, [11111, 33333]); assert.deepStrictEqual(m2.pn, [null, null]);
  // Vereinsliste der Anzeigetafel aus den Pässen der eigenen Mannschaften
  const LC = { veveto: { saison: 9, staffel: { 'Oberliga 41': 67 } }, teams: [{ id: 'g1', name: 'PBC Gelnhausen 1', liga: 'Oberliga 41' }],
    fixtures: [{ id: 'x', team: 'g1', date: '2026-10-10', home: 'SG Johannesberg 2', away: 'PBC Gelnhausen 1' }] };
  const teams = await VV.create({ fetchFn }).club(LC);
  assert.deepStrictEqual(teams, [{ team: 'PBC Gelnhausen 1', list: ['Anna Albers', 'Ben Brandt'] }], 'eigene Mannschaft auch über ein Auswärtsspiel');
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pbc-v-')), VE = require('../src/verein').create(dir);
  VE.admin({ a: 'vereinAdd', names: 'ben brandt\nOtto Ohne' });
  const gone = VE.view().members.find(m => m.name === 'Otto Ohne'); VE.admin({ a: 'vereinRemove', id: gone.id });
  let r = VE.addFromPass([...teams, { team: 'PBC Gelnhausen 2', list: ['Otto Ohne', 'Anna Albers'] }]);
  assert.strictEqual(r.added, 1, 'nur Anna neu (Ben gibt es schon, Otto wurde entfernt)'); assert.strictEqual(r.total, 3);
  assert.deepStrictEqual(VE.players().members.map(m => m.name), ['Anna Albers', 'ben brandt']);
  r = VE.addFromPass(teams); assert.strictEqual(r.added, 0, 'zweiter Abgleich: nichts doppelt');
  await assert.rejects(VV.create({ fetchFn: null }).club(LC), /nicht eingeschaltet/);
  console.log('OK, Mannschaftspässe: Gast über die Begegnung, Passnummern in der Aufstellung, Vereinsliste aus den eigenen Pässen');
})().catch(e => { console.error(e); process.exit(1); });

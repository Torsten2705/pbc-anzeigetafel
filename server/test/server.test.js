'use strict';
// Startet den Server und spielt über WebSocket ein kleines Turnier wie die Tablets.
const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.PORT = '3911'; process.env.ADMIN_PIN = '4711';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'pbc-'));
const server = require('../src/server');
const WebSocket = require('ws');

const client = () => new Promise(res => {
  const ws = new WebSocket('ws://localhost:3911/ws'); let st = null, ref = 0; const pend = {};
  ws.on('message', d => { const m = JSON.parse(d); if (m.t === 'state') st = m.state; else if (pend[m.ref]) { pend[m.ref](m); delete pend[m.ref]; } });
  ws.on('open', () => res({ ws, get st() { return st; }, send: msg => new Promise(r => { msg.ref = ++ref; pend[ref] = r; ws.send(JSON.stringify(msg)); }) }));
});
(async () => {
  const lead = await client(), tab = await client();
  assert.strictEqual((await lead.send({ t: 'auth', pin: '0000' })).t, 'err');
  assert.strictEqual((await lead.send({ t: 'auth', pin: '4711' })).t, 'auth');
  assert.strictEqual((await tab.send({ t: 'admin', pin: 'x', a: 'end' })).t, 'err');
  const r = await lead.send({ t: 'admin', pin: '4711', a: 'create', cfg: { name: 'Test', mode: 'ko', race: 2, tables: 2, players: ['A', 'B', 'C', 'D'] } });
  assert.strictEqual(r.t, 'ok', JSON.stringify(r));
  await new Promise(r => setTimeout(r, 50));
  let guard = 0;
  while (tab.st.current.stage !== 'done' && guard++ < 50) {
    const t = tab.st.current, m = Object.values(t.matches).find(x => ['called', 'live', 'confirm'].includes(x.status));
    const base = { t: 'table', table: m.table, id: m.id };
    if (m.status === 'called') await tab.send({ ...base, a: 'lag', k: 0 });
    else if (m.status === 'live') await tab.send({ ...base, a: 'rack', k: 0, d: 1 });
    else { await tab.send({ ...base, a: 'confirm', k: 0 }); await tab.send({ ...base, a: 'confirm', k: 1 }); }
    await new Promise(r => setTimeout(r, 20));
  }
  assert.ok(tab.st.current.champion, 'Turnier beendet');
  // Online-Anmeldung
  let r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupCreate', cfg: { name: 'Herbstturnier', disc: '9', mode: 'double', max: 2 } });
  const sid = r2.list[0].id;
  assert.strictEqual((await tab.send({ t: 'signup', sid, name: 'Max Muster', consent: false })).t, 'err', 'ohne Einwilligung');
  const su1 = await tab.send({ t: 'signup', sid, name: 'Max Muster', club: 'PBC', contact: '0170 123', consent: true });
  assert.strictEqual(su1.t, 'signedUp');
  assert.strictEqual((await tab.send({ t: 'signup', sid, name: 'max muster', consent: true })).t, 'err', 'doppelt');
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(tab.st.signups[0].entries[0].contact, undefined, 'Kontakt bleibt privat');
  assert.strictEqual((await tab.send({ t: 'signupCancel', sid, eid: su1.eid, token: 'FALSCH' })).t, 'err');
  assert.strictEqual((await tab.send({ t: 'signupCancel', sid, eid: su1.eid, token: su1.token })).t, 'ok');
  r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupAdd', sid, name: 'Erika Beispiel' });
  assert.strictEqual(r2.list[0].entries.length, 1);
  const http = await fetch('http://localhost:3911/api/stand').then(r => r.json());
  assert.strictEqual(http.current.champion, tab.st.current.champion);
  for (const u of ['/', '/leitung', '/tisch', '/overlay', '/tafel/', '/assets/app.css', '/assets/fonts/barlow-latin-400-normal.woff2'])
    assert.strictEqual((await fetch('http://localhost:3911' + u)).status, 200, u);
  assert.strictEqual((await fetch('http://localhost:3911/../src/server.js')).status !== 200, true);
  await new Promise(r => setTimeout(r, 300));
  assert.ok(fs.existsSync(path.join(process.env.DATA_DIR, 'stand.json')), 'Stand gespeichert');
  console.log('OK, Server-Test bestanden. Sieger:', tab.st.current.champion);
  lead.ws.close(); tab.ws.close(); server.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });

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
  // 14.1 endlos über das Tisch-Tablet: Punkte, Aufnahmen und Höchstserie kommen zurück
  assert.strictEqual((await lead.send({ t: 'admin', pin: '4711', a: 'create', cfg: { name: '14.1', mode: 'ko', disc: '14.1', race: 20, tables: 1, players: ['X', 'Y'] } })).t, 'ok');
  await new Promise(r => setTimeout(r, 30));
  { const m0 = Object.values(tab.st.current.matches)[0], b = { t: 'table', table: m0.table, id: m0.id };
    await tab.send({ ...b, a: 'lag', k: 0 });
    await tab.send({ ...b, a: 'miss', n: 10 });      // 5 Kugeln, dann Fehler
    await tab.send({ ...b, a: 'pot', n: 1 });        // Gegner 9, Neuaufbau
    assert.strictEqual((await tab.send({ ...b, a: 'pot', n: 99 })).t, 'err', 'ungültige Kugelzahl');
    await tab.send({ ...b, a: 'pot', n: 4 });        // +11 = 20, Ziel erreicht
    await new Promise(r => setTimeout(r, 20));
    assert.strictEqual(tab.st.current.matches[m0.id].status, 'confirm');
    await tab.send({ ...b, a: 'confirm', k: 0 }); await tab.send({ ...b, a: 'confirm', k: 1 });
    await new Promise(r => setTimeout(r, 20));
    const m = tab.st.current.matches[m0.id];
    assert.deepStrictEqual([m.score, m.inn, m.hs], [[5, 20], [1, 1], [5, 20]]);
    assert.strictEqual(tab.st.current.champion, m.p[1]); }
  // Spielerkonto und Online-Anmeldung
  const MAIL = require('../src/mailer');
  const lastCode = () => MAIL.outbox[0].text.match(/Code lautet: (\d{6})/)[1];
  let r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupCreate', cfg: { name: 'Herbstturnier', disc: '9', mode: 'double', max: 8 } });
  const sid = r2.list[0].id;
  assert.strictEqual((await tab.send({ t: 'signup', sid, token: 'x' })).t, 'err', 'ohne Konto keine Anmeldung');
  assert.strictEqual((await tab.send({ t: 'acctRegister', name: 'Max Muster', email: 'max@example.org', consent: false })).t, 'err', 'ohne Einwilligung');
  assert.strictEqual((await tab.send({ t: 'acctRegister', name: 'Max Muster', email: 'kaputt', consent: true })).t, 'err', 'E-Mail pruefen');
  assert.strictEqual((await tab.send({ t: 'acctRegister', name: 'Max Muster', email: 'Max@Example.org', phone: '0170 1234567', consent: true })).t, 'codeSent');
  assert.strictEqual((await tab.send({ t: 'acctVerify', email: 'max@example.org', code: '000000' })).t, 'err', 'falscher Code');
  const ses = await tab.send({ t: 'acctVerify', email: 'max@example.org', code: lastCode() });
  assert.strictEqual(ses.t, 'session', JSON.stringify(ses));
  assert.strictEqual((await tab.send({ t: 'acctRegister', name: 'Max Muster', email: 'max@example.org', consent: true })).t, 'err', 'Konto existiert');
  const su1 = await tab.send({ t: 'signup', sid, token: ses.token });
  assert.strictEqual(su1.t, 'signedUp', JSON.stringify(su1));
  assert.deepStrictEqual(su1.mine, [sid]);
  assert.match(MAIL.outbox[0].text, /Abmelde-Code: [0-9A-F]{8}/);
  assert.strictEqual((await tab.send({ t: 'signup', sid, token: ses.token })).t, 'err', 'keine Doppelanmeldung');
  await new Promise(r => setTimeout(r, 30));
  assert.strictEqual(tab.st.signups[0].entries[0].email, undefined, 'E-Mail bleibt privat');
  r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupDetails' });
  assert.strictEqual(r2.list[0].entries[0].email, 'max@example.org');
  assert.strictEqual(r2.list[0].entries[0].phone, '0170 1234567');
  // zweites Geraet: Anmeldung per Code
  assert.strictEqual((await lead.send({ t: 'acctLogin', email: 'max@example.org' })).t, 'codeSent');
  const ses2 = await lead.send({ t: 'acctVerify', email: 'max@example.org', code: lastCode() });
  assert.deepStrictEqual((await lead.send({ t: 'acctMe', token: ses2.token })).mine, [sid]);
  const can = await tab.send({ t: 'signupCancel', sid, token: ses.token });
  assert.deepStrictEqual(can.mine, []);
  r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupAdd', sid, name: 'Erika Beispiel' });
  assert.strictEqual(r2.list[0].entries.length, 1);
  assert.strictEqual((await lead.send({ t: 'admin', pin: '4711', a: 'players' })).list.length, 1);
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

'use strict';
// Startet den Server und spielt über WebSocket ein kleines Turnier wie die Tablets.
const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.PORT = '3911'; process.env.VEVETO = '0'; process.env.ADMIN_PIN = '4711';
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
    await tab.send({ ...b, a: 'miss', n: 10, aid: 'test-aid-1' });      // 5 Kugeln, dann Fehler
    // Nach einem WLAN-Aussetzer schickt das Tablet dieselbe Eingabe noch einmal: nur einmal zählen
    assert.strictEqual((await tab.send({ ...b, a: 'miss', n: 10, aid: 'test-aid-1' })).dup, true);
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
  // Online-Anmeldung ohne Konto
  const MAIL = require('../src/mailer');
  let r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupCreate', cfg: { name: 'Herbstturnier', disc: '9', mode: 'double', max: 8 } });
  const sid = r2.list[0].id;
  const su = x => tab.send(Object.assign({ t: 'signup', sid, consent: true }, x));
  assert.match((await su({ name: 'Max', phone: '0170 1234567' })).msg, /Vor- und Nachnamen/);
  assert.match((await su({ name: 'Max Muster' })).msg, /Telefonnummer oder E-Mail/);
  assert.match((await su({ name: 'Max Muster', email: 'kaputt' })).msg, /E-Mail-Adresse/);
  assert.match((await su({ name: 'Max Muster', phone: '0170 1234567', consent: false })).msg, /zustimmen/);
  const a1 = await su({ name: 'Max Muster', club: 'PBC Gelnhausen', phone: '0170 1234567' });
  assert.strictEqual(a1.t, 'signedUp', JSON.stringify(a1));
  assert.match(a1.code, /^[A-HJKMNP-Z2-9]{6}$/);
  assert.strictEqual(MAIL.outbox.length, 0, 'ohne E-Mail keine Mail');
  assert.match((await su({ name: 'max muster', phone: '06051 12345' })).msg, /schon angemeldet/);
  const a2 = await su({ name: 'Erika Beispiel', email: 'Erika@Example.org' });
  assert.strictEqual(a2.t, 'signedUp');
  assert.match(MAIL.outbox[0].text, new RegExp('Abmelde-Code: ' + a2.code));
  await new Promise(r => setTimeout(r, 30));
  assert.deepStrictEqual(Object.keys(tab.st.signups[0].entries[0]).sort(), ['club', 'id', 'name'], 'Kontakt bleibt privat');
  r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupDetails' });
  assert.strictEqual(r2.list[0].entries[0].phone, '0170 1234567');
  assert.strictEqual(r2.list[0].entries[1].email, 'erika@example.org');
  // Abmelden: falscher Code, dann Code von einem anderen Gerät (ohne eid), klein geschrieben
  assert.match((await tab.send({ t: 'signupCancel', sid, eid: a1.eid, code: 'XXXXXX' })).msg, /stimmt nicht/);
  assert.strictEqual((await lead.send({ t: 'signupCancel', sid, code: ' ' + a1.code.toLowerCase() })).t, 'cancelled');
  assert.match((await tab.send({ t: 'signupCancel', sid, eid: a1.eid, code: a1.code })).msg, /keine Anmeldung/);
  r2 = await lead.send({ t: 'admin', pin: '4711', a: 'signupAdd', sid, name: 'Hans Nachmelder' });
  assert.deepStrictEqual(r2.list[0].entries.map(e => [e.name, e.online]), [['Erika Beispiel', true], ['Hans Nachmelder', false]]);
  assert.strictEqual((await lead.send({ t: 'admin', pin: '4711', a: 'players' })).t, 'err', 'keine Spielerkonten mehr');
  // Kontaktdaten verschwinden eine Woche nach dem Turnier
  const SU = require('../src/signups');
  const L = [{ date: '2026-03-01', entries: [{ name: 'A B', email: 'a@b.de', phone: '1' }] }];
  assert.strictEqual(SU.purgeContacts(L, Date.parse('2026-03-08T12:00:00Z')), 0);
  assert.strictEqual(SU.purgeContacts(L, Date.parse('2026-03-09T01:00:00Z')), 1);
  assert.deepStrictEqual([L[0].entries[0].email, L[0].entries[0].phone], ['', '']);
  // YouTube-Livestreams je Tisch: Links werden zu Video-IDs, falsche Links abgelehnt
  const STR = require('../src/streams');
  for (const u of ['dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'youtu.be/dQw4w9WgXcQ?si=x', 'https://youtube.com/live/dQw4w9WgXcQ?feature=share', 'https://studio.youtube.com/video/dQw4w9WgXcQ/livestreaming', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'])
    assert.strictEqual(STR.videoId(u), 'dQw4w9WgXcQ', u);
  assert.throws(() => STR.videoId('https://evil.example/watch?v=dQw4w9WgXcQ'));
  assert.strictEqual((await tab.send({ t: 'admin', pin: 'x', a: 'streams', links: { 1: 'dQw4w9WgXcQ' } })).t, 'err', 'nur mit PIN');
  assert.match((await lead.send({ t: 'admin', pin: '4711', a: 'streams', links: { 1: 'kein link' } })).msg, /kein YouTube-Link/);
  assert.strictEqual((await lead.send({ t: 'admin', pin: '4711', a: 'streams', links: { 1: 'youtu.be/dQw4w9WgXcQ', 2: '', 3: 'https://youtube.com/live/abcdefghijk', 99: 'dQw4w9WgXcQ' } })).t, 'ok');
  await new Promise(r => setTimeout(r, 30));
  assert.deepStrictEqual(tab.st.streams, { 1: 'dQw4w9WgXcQ', 3: 'abcdefghijk' });
  const http = await fetch('http://localhost:3911/api/stand').then(r => r.json());
  assert.strictEqual(http.current.champion, tab.st.current.champion);
  // Kasse: nur für die Leitung, nie im öffentlichen Stand
  const kp = tab.st.current.players.find(x => x !== '__FREILOS__');
  assert.strictEqual((await tab.send({ t: 'admin', pin: 'x', a: 'kasse' })).t, 'err', 'Kasse nur mit PIN');
  const kv = await lead.send({ t: 'admin', pin: '4711', a: 'kassePaid', name: kp, paid: true });
  assert.strictEqual(kv.calc.n, 1, JSON.stringify(kv));
  assert.strictEqual(kv.jackpot.amount, 300);
  await new Promise(r => setTimeout(r, 30));
  assert.ok(!('kasse' in tab.st.current), 'Kasse nicht im WebSocket-Stand');
  assert.ok(!(await fetch('http://localhost:3911/api/stand').then(r => r.text())).includes('"kasse"'), 'Kasse nicht in /api/stand');
  assert.ok(!(await fetch('http://localhost:3911/api/turnier/' + tab.st.current.id).then(r => r.text())).includes('"kasse"'), 'Kasse nicht in /api/turnier');
  for (const u of ['/', '/impressum', '/leitung', '/tisch', '/overlay', '/live', '/tafel/', '/assets/app.css', '/assets/engine.js', '/bogen141', '/assets/spielbericht-141.png', '/assets/fonts/barlow-latin-400-normal.woff2'])
    assert.strictEqual((await fetch('http://localhost:3911' + u)).status, 200, u);
  assert.strictEqual((await fetch('http://localhost:3911/../src/server.js')).status !== 200, true);
  assert.match(await fetch('http://localhost:3911/assets/engine.js').then(r => r.text()), /window\.PBC_ENGINE=module\.exports/);
  { const bk = await lead.send({ t: 'admin', pin: '4711', a: 'backups' }); assert.strictEqual(bk.t, 'backups'); assert.ok(Array.isArray(bk.list)); }
  assert.strictEqual((await tab.send({ t: 'admin', pin: 'x', a: 'backups' })).t, 'err', 'Sicherungen nur mit PIN');
  // Vereinsstatistik über HTTP (Anzeigetafel, /statistik)
  { const v = await lead.send({ t: 'admin', pin: '4711', a: 'vereinAdd', names: 'Max Müller\nPeter Schmidt' });
    assert.strictEqual(v.t, 'verein');
    // Anzeigetafel: Einstellungen nur mit Admin- bzw. Turnierleiter-PIN entsperren
    const tp = pin => fetch('http://localhost:3911/api/tafel/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) });
    assert.strictEqual((await tp('0000')).status, 403, 'falsche PIN');
    assert.strictEqual((await (await tp('4711')).json()).ok, true, 'Admin-PIN entsperrt');
    const U = 'http://localhost:3911/api/verein/';
    assert.strictEqual((await fetch(U + 'spieler?code=NEIN12')).status, 403);
    assert.strictEqual((await fetch(U + 'spieler?key=')).status, 403, 'ohne TABLE_KEY kein Zugang über Schlüssel');
    const pl = await fetch(U + 'spieler?code=' + v.code).then(r => r.json());
    assert.strictEqual(pl.members.length, 2);
    const post = b => fetch(U + 'spiel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    const [a, b2] = pl.members.map(m => m.id);
    assert.strictEqual((await post({ code: v.code, gid: 'srv-test-1', game: '10', p: [a, b2], score: [4, 2], target: [4, 4], winner: 0 })).status, 200);
    assert.strictEqual((await post({ code: 'NEIN12', gid: 'srv-test-2', game: '10', p: [a, b2], score: [4, 2], target: [4, 4], winner: 0 })).status, 403);
    assert.strictEqual((await post({ code: v.code, gid: 'srv-test-3', game: 'xx', p: [a, b2] })).status, 400);
    const st = await fetch(U + 'statistik?code=' + v.code.toLowerCase()).then(r => r.json());
    assert.strictEqual(st.games.length, 1);
    // Mitglied trägt sich am Tablet selbst ein: sofort in der Liste, für den Vorstand als „neu“
    const neu = b => fetch(U + 'neu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    assert.strictEqual((await neu({ code: 'NEIN12', name: 'Tom Neubert' })).status, 403, 'nur mit Code oder Schlüssel');
    assert.strictEqual((await neu({ code: v.code, name: 'Tom' })).status, 400, 'Vor- und Nachname');
    const tn = await (await neu({ code: v.code, name: 'Tom  Neubert', src: 'Tisch 2' })).json();
    assert.deepStrictEqual([tn.added, tn.member.name], [true, 'Tom Neubert']);
    assert.strictEqual((await (await neu({ code: v.code, name: 'tom neubert' })).json()).added, false, 'doppelt erkannt');
    assert.ok((await fetch(U + 'spieler?code=' + v.code).then(r => r.json())).members.some(m => m.name === 'Tom Neubert'), 'sofort wählbar');
    assert.strictEqual((await post({ code: v.code, gid: 'srv-test-4', game: '9', p: [a, tn.member.id], score: [5, 3], target: [5, 5], winner: 0 })).status, 200, 'zählt sofort');
    let vv = await lead.send({ t: 'admin', pin: '4711', a: 'vereinGet' });
    assert.deepStrictEqual(vv.fresh.map(x => [x.name, x.src]), [['Tom Neubert', 'Tisch 2']]);
    vv = await lead.send({ t: 'admin', pin: '4711', who: 'liga', a: 'vereinOk', id: tn.member.id });
    assert.strictEqual(vv.fresh.length, 0, 'Passt');
    for (let i = 0; i < 9; i++) await neu({ code: v.code, name: 'Test Spieler' + 'abcdefghij'[i] });
    assert.strictEqual((await neu({ code: v.code, name: 'Zu Viele' })).status, 429, 'höchstens 10 am Tag');
    assert.ok(!JSON.stringify(await fetch('http://localhost:3911/api/stand').then(r => r.json())).includes(v.code), 'Code nicht öffentlich');
    assert.ok(fs.existsSync(path.join(process.env.DATA_DIR, 'verein.json')), 'eigene Datei');
    for (const u of ['/verein', '/statistik']) assert.strictEqual((await fetch('http://localhost:3911' + u)).status, 200, u); }
  // Ligaseite: Mannschaft + PIN; Start-PIN vom Vorstand, danach wählt der Spielführer seine eigene
  { const pins0 = JSON.parse(fs.readFileSync(path.join(process.env.DATA_DIR, 'spielfuehrer.json'), 'utf8')).pins;
    const teams = Object.keys(pins0);
    assert.ok(teams.length >= 3 && Object.values(pins0).every(p => /^\d{6}$/.test(p)), 'je Mannschaft eine 6-stellige Start-PIN');
    assert.ok(!JSON.stringify(await fetch('http://localhost:3911/api/stand').then(r => r.json())).includes(pins0[teams[0]]), 'PINs nicht öffentlich');
    const L = s => s.liga;
    const fxOf = (s, tm) => L(s).fixtures.find(f => f.team === tm && !f.result && !L(s).days[f.id]);
    const [A, B, C] = teams;
    const rej = async (pr, re) => { const r = await pr; assert.strictEqual(r.t, 'err', JSON.stringify(r)); assert.match(r.msg, re); };
    assert.strictEqual((await lead.send({ t: 'liga', who: A, pin: pins0[A], a: 'ligaAuth' })).must, true, 'Start-PIN: eigene PIN wählen');
    await rej(lead.send({ t: 'liga', who: A, pin: pins0[A], a: 'ligaStart', fid: fxOf(lead.st, A).id }), /eigene PIN/);
    await rej(lead.send({ t: 'pinSet', kind: 'liga', who: A, pin: pins0[A], neu: '123456' }), /leicht/);
    await rej(lead.send({ t: 'pinSet', kind: 'liga', who: A, pin: pins0[A], neu: '4829' }), /6 Ziffern/);
    const own = '482915';
    for (const t of [A, B]) assert.strictEqual((await lead.send({ t: 'pinSet', kind: 'liga', who: t, pin: pins0[t], neu: own })).ok, true);
    const pins = { [A]: own, [B]: own }; // gleiche PIN bei zwei Mannschaften ist erlaubt (Anmeldung mit Mannschaft)
    const me = await lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaAuth' });
    assert.deepStrictEqual([me.role, me.team, me.must], ['team', A, false]);
    await rej(lead.send({ t: 'liga', who: C, pin: own, a: 'ligaAuth' }), /Falsche PIN/);
    assert.strictEqual((await lead.send({ t: 'liga', who: A, pin: '4711', a: 'ligaAuth' })).role, 'admin');
    assert.strictEqual((await lead.send({ t: 'liga', pin: '4711', a: 'ligaAuth' })).role, 'admin');
    const fA = fxOf(lead.st, A), fB = fxOf(lead.st, B);
    await rej(lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaStart', fid: fB.id }), /nicht zu deiner Mannschaft/);
    await rej(lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaPins' }), /Admin-PIN/);
    await rej(lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaFixture', team: B, date: '2027-01-09', away: 'X' }), /nicht zu deiner Mannschaft/);
    await lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaStart', fid: fA.id });
    await new Promise(r => setTimeout(r, 100));
    const d = L(lead.st).days[fA.id];
    assert.ok(d, 'Spielführer A hat seinen Spieltag gestartet');
    await rej(lead.send({ t: 'liga', who: B, pin: pins[B], a: 'ligaReset', fid: fA.id }), /nicht zu deiner Mannschaft/);
    await rej(lead.send({ t: 'liga', who: B, pin: pins[B], a: 'restore', id: d.id, ts: 1 }), /nicht zu deiner Mannschaft/);
    assert.ok((await lead.send({ t: 'liga', who: B, pin: pins[B], a: 'backups' })).list.every(c => c.id !== d.id), 'fremde Sicherungen unsichtbar');
    assert.strictEqual((await lead.send({ t: 'liga', who: B, pin: pins[B], a: 'ligaPass' })).t, 'ok', 'Mannschaftspässe neu laden (VeVeTo im Test aus)');
    const ap = await lead.send({ t: 'liga', pin: '4711', a: 'ligaPins' });
    assert.ok(ap.pins[A] === null && ap.own[A] && ap.pins[C] === pins0[C], 'selbst gewählte PIN sieht der Admin nicht');
    const np = (await lead.send({ t: 'liga', pin: '4711', a: 'ligaPinNew', team: B })).pins;
    assert.ok(/^\d{6}$/.test(np[B]), 'neue Start-PIN');
    await rej(lead.send({ t: 'liga', who: B, pin: own, a: 'ligaAuth' }), /Falsche PIN/);
    assert.strictEqual((await lead.send({ t: 'liga', who: B, pin: np[B], a: 'ligaAuth' })).must, true);
    await lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaReset', fid: fA.id });
    assert.strictEqual((await fetch('http://localhost:3911/liga')).status, 200);
    assert.strictEqual((await fetch('http://localhost:3911/liga/2')).status, 200);
    assert.strictEqual((await fetch('http://localhost:3911/liga/admin')).status, 200);
    // Verdeckte Heim-Aufstellung erscheint nicht im öffentlichen Stand
    const fH = (await (await fetch('http://localhost:3911/api/stand')).json()).liga.fixtures.find(x => x.team === A && !x.result);
    await lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaStart', fid: fH.id });
    const rh = await lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaLineupHome', fid: fH.id, round: 1, rows: ['Geheim Eins', 'Geheim Zwei', 'Geheim Drei', 'Geheim Vier'].map((home, i) => ({ home, table: i + 1 })) });
    assert.strictEqual(rh.t, "ok", JSON.stringify(rh));
    const pub = await (await fetch('http://localhost:3911/api/stand')).text();
    assert.ok(pub.includes('"hidden"') && !pub.includes('Geheim'), 'Heimnamen verdeckt');
    await lead.send({ t: 'liga', who: A, pin: pins[A], a: 'ligaReset', fid: fH.id }); }
  // Turnierleitung: Name + eigene PIN, nur Turniere; Zugänge verwaltet nur der Admin
  { const rej = async (pr, re) => { const r = await pr; assert.strictEqual(r.t, 'err', JSON.stringify(r)); assert.match(r.msg, re); };
    let r = await lead.send({ t: 'admin', pin: '4711', a: 'staffAdd', name: 'Sportwart Test', role: 'Sportwart' });
    assert.strictEqual(r.t, 'staff'); assert.strictEqual(r.list.length, 1);
    const sw = r.list[0];
    assert.ok(/^\d{6}$/.test(sw.pin), 'Start-PIN');
    await rej(lead.send({ t: 'admin', pin: '4711', a: 'staffAdd', name: 'sportwart test' }), /gibt es schon/);
    assert.ok(!JSON.stringify(await fetch('http://localhost:3911/api/stand').then(r => r.json())).includes(sw.pin), 'PIN nicht öffentlich');
    const nm = await tab.send({ t: 'leitNames' });
    assert.deepStrictEqual(nm.list, [{ id: sw.id, name: 'Sportwart Test', role: 'Sportwart' }], 'Namen ohne PIN');
    let au = await lead.send({ t: 'auth', who: sw.id, pin: sw.pin });
    assert.deepStrictEqual([au.role, au.must, au.tableKey], ['staff', true, '']);
    await rej(lead.send({ t: 'admin', who: sw.id, pin: sw.pin, a: 'signupDetails' }), /eigene PIN/);
    await rej(lead.send({ t: 'auth', who: sw.id, pin: '4711' }), /Falsche PIN/);
    await rej(lead.send({ t: 'pinSet', kind: 'leit', who: sw.id, pin: sw.pin, neu: '111111' }), /leicht/);
    await rej(lead.send({ t: 'pinSet', kind: 'leit', who: sw.id, pin: sw.pin, neu: sw.pin }), /nicht die Start-PIN/);
    assert.strictEqual((await lead.send({ t: 'pinSet', kind: 'leit', who: sw.id, pin: sw.pin, neu: '739154' })).ok, true);
    const P = '739154';
    au = await lead.send({ t: 'auth', who: sw.id, pin: P });
    assert.deepStrictEqual([au.ok, au.role, au.name, au.job, au.must], [true, 'staff', 'Sportwart Test', 'Sportwart', false]);
    assert.strictEqual((await lead.send({ t: 'auth', who: 'admin', pin: '4711' })).role, 'admin');
    const sl = (await lead.send({ t: 'admin', who: 'admin', pin: '4711', a: 'staffList' })).list[0];
    assert.ok(sl.last > 0 && sl.own && sl.pin === null, 'zuletzt angemeldet, eigene PIN unsichtbar');
    assert.strictEqual((await lead.send({ t: 'admin', who: sw.id, pin: P, a: 'signupDetails' })).t, 'signups', 'Turnierleitung darf Turnier-Sachen');
    await rej(lead.send({ t: 'admin', who: sw.id, pin: P, a: 'staffList' }), /nur der Admin/);
    await rej(lead.send({ t: 'admin', who: sw.id, pin: P, a: 'vereinAdd', names: 'X Y' }), /nur der Admin/);
    await rej(lead.send({ t: 'admin', who: sw.id, pin: P, a: 'ligaFixture', team: 'g1', date: '2027-01-09', away: 'X' }), /nur der Admin/);
    assert.ok((await lead.send({ t: 'admin', who: sw.id, pin: P, a: 'backups' })).list.every(c => c.kind !== 'liga'), 'keine Liga-Sicherungen');
    await rej(lead.send({ t: 'pinSet', kind: 'leit', who: 'admin', pin: '4711', neu: '739154' }), /ADMIN_PIN/);
    // Liga-Recht (Sportwart): alle Mannschaften auf /liga/admin mit der eigenen PIN, aber keine Spielführer-PINs
    await rej(lead.send({ t: 'liga', who: 'admin', pin: P, a: 'ligaAuth' }), /Falsche PIN/);
    assert.strictEqual((await lead.send({ t: 'auth', who: sw.id, pin: P })).liga, false);
    r = await lead.send({ t: 'admin', pin: '4711', a: 'staffLiga', id: sw.id });
    assert.strictEqual(r.list[0].liga, true);
    assert.strictEqual((await lead.send({ t: 'auth', who: sw.id, pin: P })).liga, true);
    const spa = await lead.send({ t: 'liga', who: 'admin', pin: P, a: 'ligaAuth' });
    assert.deepStrictEqual([spa.role, spa.name], ['sport', 'Sportwart Test']);
    assert.strictEqual((await lead.send({ t: 'liga', who: sw.id, pin: P, a: 'ligaAuth' })).role, 'sport');
    await rej(lead.send({ t: 'liga', who: 'admin', pin: P, a: 'ligaPins' }), /Admin-PIN/);
    await rej(lead.send({ t: 'pinSet', kind: 'liga', who: 'admin', pin: P, neu: '582947' }), /Turnierleitung/);
    assert.strictEqual((await lead.send({ t: 'auth', who: 'liga', pin: P })).role, 'staff', 'Vereinsliste mit eigener PIN');
    assert.strictEqual((await lead.send({ t: 'admin', who: 'liga', pin: P, a: 'vereinGet' })).t, 'verein', 'Sportwart pflegt die Vereinsliste');
    await rej(lead.send({ t: 'admin', who: 'liga', pin: P, a: 'vereinCode' }), /nur der Admin/);
    for (const tm of ['g1', 'g4']) {
      assert.strictEqual((await lead.send({ t: 'liga', who: 'admin', pin: P, a: 'ligaFixture', team: tm, date: '2027-02-0' + tm.slice(1), away: 'Gast ' + tm })).t, 'ok', 'Sportwart: Spieltag für ' + tm);
    }
    await rej(lead.send({ t: 'admin', who: sw.id, pin: P, a: 'staffList' }), /nur der Admin/);
    r = await lead.send({ t: 'admin', pin: '4711', a: 'staffLiga', id: sw.id });
    await rej(lead.send({ t: 'liga', who: 'admin', pin: P, a: 'ligaAuth' }), /Falsche PIN/);
    r = await lead.send({ t: 'admin', pin: '4711', a: 'staffToggle', id: sw.id });
    assert.strictEqual(r.list[0].on, false);
    await rej(lead.send({ t: 'auth', who: sw.id, pin: P }), /Falsche PIN/);
    assert.deepStrictEqual((await tab.send({ t: 'leitNames' })).list, [], 'gesperrte Personen nicht auf der Startseite');
    r = await lead.send({ t: 'admin', pin: '4711', a: 'staffToggle', id: sw.id });
    r = await lead.send({ t: 'admin', pin: '4711', a: 'staffPin', id: sw.id });
    assert.ok(/^\d{6}$/.test(r.list[0].pin) && !r.list[0].own, 'neue Start-PIN');
    await rej(lead.send({ t: 'auth', who: sw.id, pin: P }), /Falsche PIN/);
    assert.strictEqual((await lead.send({ t: 'auth', who: sw.id, pin: r.list[0].pin })).must, true);
    r = await lead.send({ t: 'admin', pin: '4711', a: 'staffDel', id: sw.id });
    assert.strictEqual(r.list.length, 0);
    assert.ok(fs.existsSync(path.join(process.env.DATA_DIR, 'turnierleitung.json')), 'eigene Datei');
    assert.strictEqual((await fetch('http://localhost:3911/tv')).status, 200); }
  await new Promise(r => setTimeout(r, 300));
  assert.ok(fs.existsSync(path.join(process.env.DATA_DIR, 'stand.json')), 'Stand gespeichert');
  console.log('OK, Server-Test bestanden. Sieger:', tab.st.current.champion);
  lead.ws.close(); tab.ws.close(); server.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });

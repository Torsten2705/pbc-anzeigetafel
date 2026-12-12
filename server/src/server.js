'use strict';
// Kleiner Server: liefert die Seiten aus, hält den Turnierstand und schickt jede Änderung
// sofort per WebSocket an alle Geräte (Turnierleitung, Tisch-Tablets, Zuschauer, OBS).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { WebSocketServer } = require('ws');
const E = require('./engine');
const SU = require('./signups');
const MAIL = require('./mailer');
const ST = require('./streams');
const LG = require('./liga');
const KA = require('./kasse');
const SNAP = require('./snapshots');
const VEREIN = require('./verein');
const CAPT = require('./captains');
const VV = require('./veveto');
const STAFF = require('./staff');
// engine.js als Browser-Skript (window.PBC_ENGINE) für die Tablets
const ENGINE_JS = '(function(){var module={exports:{}},exports=module.exports;\n' + fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8') + '\nwindow.PBC_ENGINE=module.exports;})();\n';

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const PUBLIC = path.join(__dirname, '..', 'public');
let ADMIN_PIN = process.env.ADMIN_PIN || '';
const TABLE_KEY = process.env.TABLE_KEY || '';
if (!ADMIN_PIN) {
  ADMIN_PIN = String(crypto.randomInt(100000, 999999));
  console.log(`ADMIN_PIN ist nicht gesetzt. PIN für diesen Start: ${ADMIN_PIN}`);
}

// ---------- Zustand ----------
const STATE_FILE = path.join(DATA_DIR, 'stand.json');
let state = { current: null, archive: [], signups: [] };
let stateBroken = false;
if (fs.existsSync(STATE_FILE)) {
  try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) {
    // Beschädigte Hauptdatei aufheben und laufendes Turnier/Spieltag aus der Minutensicherung holen
    stateBroken = true;
    console.error('[Stand] stand.json ist beschädigt:', e.message);
    try { fs.renameSync(STATE_FILE, STATE_FILE + '.kaputt-' + Date.now()); } catch { /* egal */ }
  }
}
state.signups = state.signups || [];
state.streams = state.streams || {};
LG.init(state);
delete state.players; // frühere Spielerkonten (gibt es nicht mehr)
fs.mkdirSync(DATA_DIR, { recursive: true });
const snapshots = SNAP.create(DATA_DIR);
// Mannschaftspässe (VeVeTo) für laufende Spieltage im Hintergrund laden; VEVETO=0 schaltet es ab (Tests)
const passes = VV.create({ fetchFn: process.env.VEVETO === '0' ? null : globalThis.fetch, onChange: () => { save(); broadcast(); }, log: m => console.log('[VeVeTo] ' + m) });
setTimeout(() => passes.need(state.liga), 2000).unref(); setInterval(() => passes.need(state.liga), 3600000).unref();
// Vereinsliste der Anzeigetafel: Spieler aus den Mannschaftspässen der eigenen Mannschaften (beim Start und täglich)
let clubBusy = null;
function clubSync() {
  if (!clubBusy) clubBusy = passes.club(state.liga).then(teams => { const r = verein.addFromPass(teams); console.log(`[VeVeTo] Vereinsliste: ${r.added} neu, ${r.total} in den Pässen`); return r; })
    .finally(() => { clubBusy = null; });
  return clubBusy;
}
if (process.env.VEVETO !== '0') {
  setTimeout(() => clubSync().catch(e => console.log('[VeVeTo] Vereinsliste: ' + e.message)), 8000).unref();
  setInterval(() => clubSync().catch(e => console.log('[VeVeTo] Vereinsliste: ' + e.message)), 24 * 3600e3).unref();
}
// Vereinsstatistik: eigene Datei data/verein.json, getrennt vom Turnierbetrieb
const verein = VEREIN.create(DATA_DIR);
// Spielführer-PINs je Mannschaft: eigene Datei data/spielfuehrer.json
// Spielführer-PINs je Mannschaft (data/spielfuehrer.json) und Turnierleitung mit eigener PIN
// (data/turnierleitung.json). Angemeldet wird immer mit Name bzw. Mannschaft + PIN.
const captains = CAPT.create(DATA_DIR);
const staff = STAFF.create(DATA_DIR);
captains.ensure(state.liga.teams);
if (stateBroken) {
  const got = snapshots.recover(state);
  console.error('[Stand] aus der Sicherung geholt:', got.length ? got.join(', ') : 'nichts');
}
// Jede Minute das laufende Turnier und die laufenden Spieltage sichern (die letzten 10 je Turnier/Spieltag)
setInterval(() => snapshots.tick(state), +process.env.SNAPSHOT_MS || 60000).unref();

let saveTimer = null;
// Kontaktdaten eine Woche nach dem Turnier löschen (beim Start und stündlich)
const purge = () => { if (SU.purgeContacts(state.signups)) save(); };
setTimeout(purge, 0); setInterval(purge, 3600000).unref();

function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state));
  fs.renameSync(tmp, STATE_FILE);
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 150);
}
// Beim Beenden (Update, Neustart) den letzten Stand sofort schreiben und sichern
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { try { saveNow(); snapshots.tick(state); verein.saveNow(); } catch (e) { console.error(e.message); } process.exit(0); });

const summary = t => ({ id: t.id, name: t.name, disc: t.disc, mode: t.mode, champion: t.champion, createdAt: t.createdAt, players: t.players.length });
const publicState = () => ({ now: Date.now(), current: KA.publicTournament(state.current), archive: state.archive.map(summary), signups: SU.publicView(state.signups), streams: state.streams, liga: LG.publicView(state.liga), tableKeyRequired: !!TABLE_KEY });

// ---------- HTTP ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.apk': 'application/vnd.android.package-archive',
};
const ROUTES = { '/': 'index.html', '/leitung': 'leitung.html', '/tisch': 'tisch.html', '/overlay': 'overlay.html', '/tafel': 'tafel/index.html', '/anmeldung': 'anmeldung.html', '/monitor': 'monitor.html', '/live': 'live.html', '/spielbericht': 'spielbericht.html', '/bogen141': 'bogen141.html', '/verein': 'verein.html', '/liga': 'liga.html', '/liga/admin': 'liga.html', '/liga/1': 'liga.html', '/liga/2': 'liga.html', '/liga/3': 'liga.html', '/liga/4': 'liga.html', '/liga/5': 'liga.html', '/liga/6': 'liga.html', '/liga/7': 'liga.html', '/liga/8': 'liga.html', '/liga/9': 'liga.html', '/tv': 'tv.html', '/statistik': 'statistik.html', '/apps': 'apps.html', '/offline': 'offline/index.html', '/impressum': 'impressum.html', '/datenschutz': 'impressum.html' };

// Impressum und Datenschutz: Vereinsdaten kommen aus der .env (nicht ins Repository)
const escHtml = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function impressum(html) {
  const env = k => (process.env['IMPRESSUM_' + k] || '').trim();
  const val = (k, def) => { const v = env(k) || def || ''; return v ? escHtml(v).replace(/\s*\|\s*/g, '\n') : '<span class="missing">noch nicht eingetragen</span>'; };
  const map = { VEREIN: val('VEREIN', 'PBC Gelnhausen e.V.'), ANSCHRIFT: val('ANSCHRIFT'), VERTRETEN: val('VERTRETEN'), KONTAKT: val('KONTAKT'),
    KONTAKT_KURZ: val('KONTAKT').replace(/\n/g, ', '), REGISTER_BLOCK: env('REGISTER') ? '<h3>Registereintrag</h3>\n  <p class="addr">' + val('REGISTER') + '</p>' : '', INHALT: val('INHALT', env('VERTRETEN')), HOSTER: val('HOSTER', 'Hetzner Online GmbH, Gunzenhausen') };
  return html.replace(/\{\{(\w+)\}\}/g, (m, k) => map[k] ?? m);
}

function send(res, code, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(code, Object.assign({ 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' }, extra));
  res.end(body);
}

const keyOk = k => { if (!TABLE_KEY || typeof k !== 'string') return false; const a = Buffer.from(k), b = Buffer.from(TABLE_KEY); return a.length === b.length && require('crypto').timingSafeEqual(a, b); };
// ---------- Vereinsstatistik (Anzeigetafel und /statistik, nur mit Vereins-Code) ----------
const codeFails = new Map();
function vereinApi(req, res, url, p) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const json = (code, obj) => send(res, code, JSON.stringify(obj), 'application/json', { 'Cache-Control': 'no-store' });
  // Zugang: Vereins-Code oder – für Spielerliste und Ergebnisse – der Tischschlüssel der Tisch-Tablets
  const check = (code, key) => {
    const f = codeFails.get(ip) || { n: 0, until: 0 };
    if (Date.now() < f.until) { json(429, { err: 'Zu viele falsche Codes. Bitte eine Minute warten.' }); return false; }
    if (verein.codeOk(code) || (key != null && keyOk(key))) { codeFails.delete(ip); return true; }
    f.n++; if (f.n >= 8) { f.until = Date.now() + 60000; f.n = 0; } codeFails.set(ip, f);
    json(403, { err: code ? 'Vereins-Code stimmt nicht.' : 'Tischschlüssel stimmt nicht. Tisch-Link neu öffnen oder Vereins-Code eintragen.' }); return false;
  };
  if (req.method === 'GET' && p === '/api/verein/spieler') return check(url.searchParams.get('code'), url.searchParams.get('key')) && json(200, verein.players());
  if (req.method === 'GET' && p === '/api/verein/statistik') return check(url.searchParams.get('code')) && json(200, verein.stats());
  if (req.method === 'POST' && p === '/api/verein/spiel') {
    let body = '', big = false;
    req.on('data', c => { body += c; if (body.length > 8192) { big = true; req.destroy(); } });
    req.on('end', () => {
      if (big) return;
      let b; try { b = JSON.parse(body); } catch { return json(400, { err: 'Ungültige Daten.' }); }
      if (!check(b && b.code, b && b.key)) return;
      try { json(200, verein.addGame(b)); } catch (e) { json(400, { err: e.message }); }
    });
    return;
  }
  // Mitglied trägt sich am Tablet selbst in die Vereinsliste ein (höchstens 10 neue Namen am Tag je Anschluss)
  if (req.method === 'POST' && p === '/api/verein/neu') {
    let body = '', big = false;
    req.on('data', c => { body += c; if (body.length > 2048) { big = true; req.destroy(); } });
    req.on('end', () => {
      if (big) return;
      let b; try { b = JSON.parse(body); } catch { return json(400, { err: 'Ungültige Daten.' }); }
      if (!check(b && b.code, b && b.key)) return;
      const day = new Date().toDateString(), r = selfAdds.get(ip) || { day, n: 0 };
      if (r.day !== day) { r.day = day; r.n = 0; }
      if (r.n >= 10) return json(429, { err: 'Heute wurden schon 10 neue Namen eingetragen. Bitte beim Vorstand melden.' });
      try { const out = verein.selfAdd(b.name, { src: b.src }); if (out.added) { r.n++; selfAdds.set(ip, r); } json(200, out); } catch (e) { json(400, { err: e.message }); }
    });
    return;
  }
  return json(404, { err: 'Nicht gefunden.' });
}
const selfAdds = new Map();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p === '/health') return send(res, 200, 'ok\n');
  if (p === '/api/stand') return send(res, 200, JSON.stringify(publicState()), 'application/json', { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  if (p.startsWith('/api/verein/')) return vereinApi(req, res, url, p);
  // Anzeigetafel: Vereinseinstellungen (Name, Tisch, Logo, Farben) nur mit Admin- oder Turnierleiter-PIN
  if (req.method === 'POST' && p === '/api/tafel/pin') {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const json = (code, obj) => send(res, code, JSON.stringify(obj), 'application/json', { 'Cache-Control': 'no-store' });
    let body = '';
    req.on('data', c => { body += c; if (body.length > 512) req.destroy(); });
    req.on('end', () => {
      let b = {}; try { b = JSON.parse(body); } catch { /* leer */ }
      try { const w = pinCheck(ip, b.pin, x => (CAPT.same(x, ADMIN_PIN) ? ADMIN : staff.any(x))); json(200, { ok: true, name: w.name }); }
      catch (e) { json(403, { err: e.message }); }
    });
    return;
  }
  const arch = p.match(/^\/api\/turnier\/([\w-]+)$/);
  if (arch) {
    const t = state.archive.find(x => x.id === arch[1]) || (state.current && state.current.id === arch[1] ? state.current : null);
    return t ? send(res, 200, JSON.stringify(KA.publicTournament(t)), 'application/json', { 'Access-Control-Allow-Origin': '*' }) : send(res, 404, 'Nicht gefunden');
  }
  // Turnierlogik für die Tablets (rechnen weiter, wenn das WLAN kurz weg ist)
  if (p === '/assets/engine.js') return send(res, 200, ENGINE_JS, 'text/javascript; charset=utf-8', { 'Cache-Control': 'no-cache' });
  if (p === '/tafel') return send(res, 301, '', 'text/plain', { Location: '/tafel/' });
  if (p.endsWith('/') && p !== '/') p = p.slice(0, -1);
  const rel = ROUTES[p] || p.replace(/^\/+/, '');
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Verboten');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Nicht gefunden');
    const ext = path.extname(file);
    if (rel === 'impressum.html') buf = impressum(buf.toString('utf8'));
    // HTML, JS und CSS immer frisch prüfen: sonst passt nach einem Update eine neue Seite nicht zum alten client.js
    const cache = ['.html', '.js', '.css', '.json'].includes(ext) ? 'no-cache' : ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
    send(res, 200, buf, TYPES[ext] || 'application/octet-stream', { 'Cache-Control': cache });
  });
});

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });
const fails = new Map(); // falsche PIN-Eingaben je IP bremsen
const signupRate = new Map(); // Anmeldungen je IP begrenzen

const syncTables = () => LG.sync(state);
const seenAids = new Map(); // schon verarbeitete Tablet-Eingaben (aid)

function broadcast() {
  const msg = JSON.stringify({ t: 'state', state: publicState() });
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
  save();
}

// PIN prüfen mit Bremse gegen Raten (5 falsche je Minute und IP); test liefert das Ergebnis oder null
function pinCheck(ip, pin, test) {
  const f = fails.get(ip) || { n: 0, until: 0 };
  if (Date.now() < f.until) throw new Error('Zu viele falsche PINs. Bitte eine Minute warten.');
  const r = test(String(pin || ''));
  if (!r) {
    f.n++; if (f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; }
    fails.set(ip, f);
    throw new Error('Falsche PIN.');
  }
  fails.delete(ip);
  return r;
}
const pinOk = (ip, pin) => pinCheck(ip, pin, p => CAPT.same(p, ADMIN_PIN));
const ADMIN = { role: 'admin', id: 'admin', name: 'Admin', job: 'Vorstand' };
// Turnierleitung: who = 'admin' (oder leer) → Admin-PIN; who = Personen-ID → deren PIN (nur freigeschaltet)
const leitWho = (ip, pin, who) => pinCheck(ip, pin, p => {
  if (!who || who === 'admin') return CAPT.same(p, ADMIN_PIN) ? ADMIN : null;
  // Vereinsliste (/verein): Admin-PIN oder eigene PIN einer Person mit Liga-Recht (Sportwart)
  if (who === 'liga') { if (CAPT.same(p, ADMIN_PIN)) return ADMIN; const s = staff.any(p, true); return s ? { role: 'staff', id: s.id, name: s.name, job: s.role, liga: true } : null; }
  const x = staff.check(String(who), p);
  return x ? { role: 'staff', id: x.id, name: x.name, job: x.role, must: x.must, liga: x.liga } : null;
});
// Ligaseite: Admin-PIN (alle Mannschaften), Turnierleitung mit Liga-Recht (Sportwart: alle Mannschaften,
// eigene PIN, über /liga/admin) oder PIN der gewählten Mannschaft (nur diese)
const ligaWho = (ip, pin, who) => pinCheck(ip, pin, p => {
  if (CAPT.same(p, ADMIN_PIN)) return { role: 'admin' };
  const w = String(who || '');
  if (!w || w === 'admin' || /^s[0-9a-f]{8}$/.test(w)) {
    // auf /liga/admin genügt die eigene PIN; mit Personen-ID (Sprung aus der Turnierleitung) wird sie geprüft
    const s = !w || w === 'admin' ? staff.any(p, true) : staff.check(w, p);
    return s && (s.liga !== false) && !s.must ? { role: 'sport', id: s.id, name: s.name, job: s.role } : null;
  }
  const x = who && who !== 'admin' ? captains.check(String(who), p) : null;
  return x ? { role: 'team', team: x.team, must: x.must } : null;
});
const MUST = 'Bitte zuerst eine eigene PIN wählen.';

// Spielführer und Vorstand auf /liga
function ligaMsg(msg, ip) {
  captains.ensure(state.liga.teams);
  const who = ligaWho(ip, msg.pin, msg.who), a = msg.a, admin = who.role === 'admin';
  const mine = x => admin || who.role === 'sport' || LG.allowed(state, who.team, x);
  if (who.role === 'sport') staff.touch(who.id);
  if (a === 'ligaAuth') return { t: 'ligaAuth', role: who.role, team: who.team || null, must: !!who.must, name: who.name || '', job: who.job || '' };
  if (who.must) throw new Error(MUST);
  if (a === 'ligaPins' || a === 'ligaPinNew') {
    if (!admin) throw new Error('Nur mit der Admin-PIN.');
    if (a === 'ligaPinNew') captains.renew(String(msg.team || ''));
    return { t: 'ligaPins', pins: captains.all(), own: captains.own() };
  }
  if (a === 'backups') return { t: 'backups', list: snapshots.list(state).filter(c => c.kind === 'liga' && mine({ a, id: c.id })) };
  if (a === 'restore') {
    if (!mine({ a, id: String(msg.id || '') })) throw new Error('Dieser Spieltag gehört nicht zu deiner Mannschaft.');
    snapshots.restore(state, String(msg.id || ''), msg.ts);
    syncTables(); broadcast();
    return { t: 'backups', list: snapshots.list(state).filter(c => c.kind === 'liga' && mine({ a, id: c.id })) };
  }
  if (!/^liga[A-Z]/.test(String(a))) throw new Error('Unbekannte Aktion.');
  if (a === 'ligaPass') { passes.need(state.liga, true); return { t: 'ok' }; } // Mannschaftspässe neu laden
  if (!mine(msg)) throw new Error('Das gehört nicht zu deiner Mannschaft.');
  LG.admin(state, msg);
  passes.need(state.liga);
  syncTables(); broadcast();
  return { t: 'ok' };
}

function handle(msg, ip) {
  if (msg.t === 'auth') {
    const who = leitWho(ip, msg.pin, msg.who);
    if (who.role === 'staff') staff.touch(who.id);
    return { t: 'auth', ok: true, tableKey: who.must ? '' : TABLE_KEY, role: who.role, id: who.id, name: who.name, job: who.job, must: !!who.must, liga: who.role === 'admin' || !!who.liga };
  }
  // Namen der Turnierleitung für die Startseite (nur Name und Aufgabe)
  if (msg.t === 'leitNames') return { t: 'leitNames', list: staff.names() };
  // Eigene PIN wählen oder ändern (Turnierleitung: kind 'leit', Spielführer: kind 'liga')
  if (msg.t === 'pinSet') {
    const w = msg.kind === 'liga' ? ligaWho(ip, msg.pin, msg.who) : leitWho(ip, msg.pin, msg.who);
    if (w.role === 'admin') throw new Error('Die Admin-PIN wird in der Server-Einstellung ADMIN_PIN festgelegt.');
    if (w.role === 'sport') throw new Error('Die eigene PIN bitte in der Turnierleitung ändern.');
    if (msg.kind === 'liga') captains.setOwn(w.team, msg.neu); else staff.setOwn(w.id, msg.neu);
    return { t: 'pinSet', ok: true };
  }

  // ---- Online-Anmeldung (ohne Konto) ----
  const limit = () => {
    const r = signupRate.get(ip) || { n: 0, since: Date.now() };
    if (Date.now() - r.since > 3600000) { r.n = 0; r.since = Date.now(); }
    if (++r.n > 30) throw new Error('Zu viele Versuche von diesem Gerät. Bitte später erneut versuchen.');
    signupRate.set(ip, r);
  };
  if (msg.t === 'signup') {
    limit();
    const r = SU.register(state.signups, msg);
    if (r.entry.email) MAIL.send(Object.assign({ to: r.entry.email }, MAIL.templates.signedUp(r.entry.name, r.tournament, r.code)));
    broadcast();
    return { t: 'signedUp', sid: r.sid, eid: r.eid, code: r.code, name: r.entry.name };
  }
  if (msg.t === 'signupCancel') {
    limit();
    const r = SU.cancel(state.signups, msg);
    if (r.entry.email) MAIL.send(Object.assign({ to: r.entry.email }, MAIL.templates.cancelled(r.entry.name, r.tournament)));
    broadcast();
    return { t: 'cancelled', sid: msg.sid, eid: r.entry.id };
  }

  if (msg.t === 'admin') {
    const who = leitWho(ip, msg.pin, msg.who), boss = who.role === 'admin';
    if (who.must) throw new Error(MUST);
    const a = String(msg.a || '');
    // Turnierleitung (eigene PIN): nur Turniere – Zugänge, Liga und Vereinsliste bleiben beim Admin
    if (!boss && (/^(staff|liga)/.test(a) || (/^verein/.test(a) && (!who.liga || a === 'vereinCode')))) throw new Error('Das darf nur der Admin (Vorstand).');
    const mineB = c => boss || c.kind !== 'liga';
    if (a.startsWith('staff')) {
      if (a === 'staffAdd') staff.add(msg.name, msg.role);
      else if (a === 'staffToggle') staff.toggle(String(msg.id || ''));
      else if (a === 'staffLiga') staff.toggleLiga(String(msg.id || ''));
      else if (a === 'staffPin') staff.renew(String(msg.id || ''));
      else if (a === 'staffDel') staff.remove(String(msg.id || ''));
      else if (a !== 'staffList') throw new Error('Unbekannte Aktion.');
      return { t: 'staff', list: staff.list() };
    }
    if (a === 'signupDetails') return { t: 'signups', list: SU.adminView(state.signups) };
    if (a === 'vereinPass') {
      if (process.env.VEVETO === '0') throw new Error('VeVeTo ist auf diesem Server ausgeschaltet.');
      return clubSync().then(() => verein.view(), e => { throw new Error('Mannschaftspässe nicht geladen: ' + e.message); });
    }
    if (a.startsWith('verein')) return verein.admin(msg);
    if (a === 'backups') return { t: 'backups', list: snapshots.list(state).filter(mineB) };
    if (a === 'restore') {
      const id = String(msg.id || '');
      if (!boss && !snapshots.list(state).some(c => c.id === id && mineB(c))) throw new Error('Das darf nur der Admin (Vorstand).');
      snapshots.restore(state, id, msg.ts);
      syncTables();
      broadcast();
      return { t: 'backups', list: snapshots.list(state).filter(mineB) };
    }
    if (a === 'outbox') return { t: 'outbox', list: MAIL.outbox, configured: MAIL.configured() };
    if (a.startsWith('signup')) {
      SU.adminAction(state.signups, msg);
      broadcast();
      return { t: 'signups', list: SU.adminView(state.signups) };
    }
    if (a === 'streams') {
      state.streams = ST.set(msg.links);
      broadcast();
      return { t: 'ok' };
    }
    // Turnierkasse: Startgeld, Preisgeld, Jackpot (nicht öffentlich, Antwort direkt an die Leitung)
    if (a === 'kasse' || /^kasse[A-Z]/.test(a)) {
      const r = KA.action(state, msg, boss);
      if (a !== 'kasse') broadcast();
      return r;
    }
    if (a.startsWith('liga')) {
      LG.admin(state, msg);
      syncTables();
      broadcast();
      return { t: 'ok' };
    }
    if (a === 'create') {
      if (state.current && state.current.stage !== 'done' && !msg.force) throw new Error('Es läuft noch ein Turnier. Erst beenden oder „Trotzdem neu starten“ wählen.');
      const t = E.create(Object.assign({}, msg.cfg || {}, { extraBusy: LG.busyTables(state) }));
      if (state.current) state.archive.unshift(state.current);
      state.current = t;
      KA.attach(state, t);
    } else if (a === 'end') {
      if (state.current) { state.archive.unshift(state.current); state.current = null; }
    } else if (a === 'deleteArchive') {
      state.archive = state.archive.filter(x => x.id !== msg.id);
    } else {
      if (!state.current) throw new Error('Kein Turnier aktiv.');
      E.adminAction(state.current, msg);
    }
    syncTables();
    state.archive = state.archive.slice(0, 100);
    broadcast();
    return { t: 'ok' };
  }

  if (msg.t === 'liga') return ligaMsg(msg, ip);

  if (msg.t === 'table') {
    if (TABLE_KEY && msg.key !== TABLE_KEY) throw new Error('Dieses Tablet ist nicht freigeschaltet. Link mit Schlüssel neu öffnen.');
    // Eingaben, die das Tablet nach einem WLAN-Aussetzer erneut schickt, nur einmal zählen
    const aid = typeof msg.aid === 'string' && /^[\w-]{6,64}$/.test(msg.aid) ? msg.aid : null;
    if (aid && seenAids.has(aid)) return { t: 'ok', dup: true };
    if (!LG.table(state, msg)) {
      if (!state.current) throw new Error('Kein Turnier aktiv.');
      E.tableAction(state.current, msg);
    }
    if (aid) { seenAids.set(aid, 1); if (seenAids.size > 5000) seenAids.delete(seenAids.keys().next().value); }
    syncTables();
    broadcast();
    return { t: 'ok' };
  }
  throw new Error('Unbekannte Nachricht.');
}

wss.on('connection', (ws, req) => {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  ws.send(JSON.stringify({ t: 'state', state: publicState() }));
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    try {
      const r = handle(msg, ip);
      if (r && typeof r.then === 'function') r.then(x => ws.send(JSON.stringify(Object.assign({ ref: msg.ref }, x))), e => ws.send(JSON.stringify({ t: 'err', ref: msg.ref, msg: e.message })));
      else if (r) ws.send(JSON.stringify(Object.assign({ ref: msg.ref }, r)));
    } catch (e) {
      ws.send(JSON.stringify({ t: 'err', ref: msg.ref, msg: e.message }));
    }
  });
});
// Verbindungen prüfen, damit Tablets nach WLAN-Aussetzern sauber neu verbinden
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); }
}, 25000).unref();

server.listen(PORT, () => console.log(`PBC Turnier läuft auf Port ${PORT}`));
module.exports = server;

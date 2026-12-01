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
const AC = require('./accounts');
const MAIL = require('./mailer');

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
try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { /* erster Start */ }
state.signups = state.signups || [];
state.players = state.players || [];
fs.mkdirSync(DATA_DIR, { recursive: true });

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = STATE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state));
    fs.renameSync(tmp, STATE_FILE);
  }, 150);
}

const summary = t => ({ id: t.id, name: t.name, disc: t.disc, mode: t.mode, champion: t.champion, createdAt: t.createdAt, players: t.players.length });
const publicState = () => ({ current: state.current, archive: state.archive.map(summary), signups: SU.publicView(state.signups), tableKeyRequired: !!TABLE_KEY });

// ---------- HTTP ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
const ROUTES = { '/': 'index.html', '/leitung': 'leitung.html', '/tisch': 'tisch.html', '/overlay': 'overlay.html', '/tafel': 'tafel/index.html', '/anmeldung': 'anmeldung.html', '/monitor': 'monitor.html' };

function send(res, code, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(code, Object.assign({ 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' }, extra));
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p === '/health') return send(res, 200, 'ok\n');
  if (p === '/api/stand') return send(res, 200, JSON.stringify(publicState()), 'application/json', { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  const arch = p.match(/^\/api\/turnier\/([\w-]+)$/);
  if (arch) {
    const t = state.archive.find(x => x.id === arch[1]) || (state.current && state.current.id === arch[1] ? state.current : null);
    return t ? send(res, 200, JSON.stringify(t), 'application/json', { 'Access-Control-Allow-Origin': '*' }) : send(res, 404, 'Nicht gefunden');
  }
  if (p === '/tafel') return send(res, 301, '', 'text/plain', { Location: '/tafel/' });
  if (p.endsWith('/') && p !== '/') p = p.slice(0, -1);
  const rel = ROUTES[p] || p.replace(/^\/+/, '');
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Verboten');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Nicht gefunden');
    const ext = path.extname(file);
    const cache = ext === '.html' || file.endsWith('sw.js') ? 'no-cache' : ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
    send(res, 200, buf, TYPES[ext] || 'application/octet-stream', { 'Cache-Control': cache });
  });
});

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });
const fails = new Map(); // falsche PIN-Eingaben je IP bremsen
const signupRate = new Map(); // Anmeldungen je IP begrenzen

function broadcast() {
  const msg = JSON.stringify({ t: 'state', state: publicState() });
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
  save();
}

function pinOk(ip, pin) {
  const f = fails.get(ip) || { n: 0, until: 0 };
  if (Date.now() < f.until) throw new Error('Zu viele falsche PINs. Bitte eine Minute warten.');
  const a = Buffer.from(String(pin || '')), b = Buffer.from(ADMIN_PIN);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) {
    f.n++; if (f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; }
    fails.set(ip, f);
    throw new Error('Falsche PIN.');
  }
  fails.delete(ip);
}

function handle(msg, ip) {
  if (msg.t === 'auth') { pinOk(ip, msg.pin); return { t: 'auth', ok: true }; }

  // ---- Spielerkonten und Online-Anmeldung ----
  const limit = () => {
    const r = signupRate.get(ip) || { n: 0, since: Date.now() };
    if (Date.now() - r.since > 3600000) { r.n = 0; r.since = Date.now(); }
    if (++r.n > 30) throw new Error('Zu viele Versuche von diesem Gerät. Bitte später erneut versuchen.');
    signupRate.set(ip, r);
  };
  const me = p => ({ player: AC.publicPlayer(p), mine: SU.playerStatus(state.signups, p) });
  if (msg.t === 'acctRegister' || msg.t === 'acctLogin') {
    limit();
    const isNew = msg.t === 'acctRegister';
    const r = isNew ? AC.register(state.players, msg) : AC.requestLogin(state.players, msg);
    MAIL.send(Object.assign({ to: r.player.email }, MAIL.templates.code(r.player.name, r.code, isNew)));
    save();
    return { t: 'codeSent', email: r.player.email };
  }
  if (msg.t === 'acctVerify') {
    limit();
    const r = AC.verify(state.players, msg);
    save();
    return Object.assign({ t: 'session', token: r.token }, me(r.player));
  }
  if (msg.t === 'acctMe') {
    const p = AC.bySession(state.players, msg.token);
    if (!p) throw new Error('Bitte erneut anmelden.');
    return Object.assign({ t: 'me' }, me(p));
  }
  if (msg.t === 'acctUpdate') { const p = AC.update(state.players, msg.token, msg); save(); return Object.assign({ t: 'me' }, me(p)); }
  if (msg.t === 'acctLogout') { AC.logout(state.players, msg.token); save(); return { t: 'ok' }; }
  if (msg.t === 'signup') {
    limit();
    const p = AC.bySession(state.players, msg.token);
    if (!p) throw new Error('Bitte zuerst registrieren oder anmelden.');
    const r = SU.register(state.signups, msg, p);
    MAIL.send(Object.assign({ to: p.email }, MAIL.templates.signedUp(p.name, r.tournament, r.token)));
    broadcast();
    return Object.assign({ t: 'signedUp', sid: r.sid, name: r.name }, me(p));
  }
  if (msg.t === 'signupCancel') {
    limit();
    const p = msg.token && !msg.eid ? AC.bySession(state.players, msg.token) : null;
    if (msg.token && !msg.eid && !p) throw new Error('Bitte erneut anmelden.');
    const r = SU.cancel(state.signups, msg, p);
    if (r.entry.email) MAIL.send(Object.assign({ to: r.entry.email }, MAIL.templates.cancelled(r.entry.name, r.tournament)));
    broadcast();
    return p ? Object.assign({ t: 'me' }, me(p)) : { t: 'ok' };
  }

  if (msg.t === 'admin') {
    pinOk(ip, msg.pin);
    const a = msg.a;
    if (a === 'signupDetails') return { t: 'signups', list: SU.adminView(state.signups) };
    if (a === 'players') return { t: 'players', list: AC.adminView(state.players) };
    if (a === 'playerDelete') { AC.remove(state.players, msg.id); save(); return { t: 'players', list: AC.adminView(state.players) }; }
    if (a === 'outbox') return { t: 'outbox', list: MAIL.outbox, configured: MAIL.configured() };
    if (String(a).startsWith('signup')) {
      SU.adminAction(state.signups, msg);
      broadcast();
      return { t: 'signups', list: SU.adminView(state.signups) };
    }
    if (a === 'create') {
      if (state.current && state.current.stage !== 'done' && !msg.force) throw new Error('Es läuft noch ein Turnier. Erst beenden oder „Trotzdem neu starten“ wählen.');
      const t = E.create(msg.cfg || {});
      if (state.current) state.archive.unshift(state.current);
      state.current = t;
    } else if (a === 'end') {
      if (state.current) { state.archive.unshift(state.current); state.current = null; }
    } else if (a === 'deleteArchive') {
      state.archive = state.archive.filter(x => x.id !== msg.id);
    } else {
      if (!state.current) throw new Error('Kein Turnier aktiv.');
      E.adminAction(state.current, msg);
    }
    state.archive = state.archive.slice(0, 100);
    broadcast();
    return { t: 'ok' };
  }

  if (msg.t === 'table') {
    if (TABLE_KEY && msg.key !== TABLE_KEY) throw new Error('Dieses Tablet ist nicht freigeschaltet. Link mit Schlüssel neu öffnen.');
    if (!state.current) throw new Error('Kein Turnier aktiv.');
    E.tableAction(state.current, msg);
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
      if (r) ws.send(JSON.stringify(Object.assign({ ref: msg.ref }, r)));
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

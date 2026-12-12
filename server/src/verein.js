'use strict';
// Vereinsstatistik: Liste der Vereinsspieler und freie Spiele an der Anzeigetafel
// (auch 14.1-Training allein). Eigene Datei data/verein.json – getrennt vom Turnierbetrieb.
// Sehen und Eintragen nur mit dem Vereins-Code; die Liste pflegt die Leitung mit der PIN (/verein).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const GAMES = ['8', '9', '10', '14.1', 'op', 'bank'];
const MAX_GAMES = 20000;
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const newCode = () => Array.from({ length: 6 }, () => ALPHA[crypto.randomInt(ALPHA.length)]).join('');
const newId = () => 's' + crypto.randomBytes(5).toString('hex');
const int = (x, lo, hi) => { const n = Number(x); if (!Number.isInteger(n) || n < lo || n > hi) throw new Error('Ungültige Angaben im Ergebnis.'); return n; };

function create(dataDir) {
  const FILE = path.join(dataDir, 'verein.json');
  let V = { code: null, members: [], games: [] };
  let fresh = true;
  try { V = Object.assign(V, JSON.parse(fs.readFileSync(FILE, 'utf8'))); fresh = false; } catch { /* erster Start */ }
  if (!V.code) V.code = newCode();
  let timer = null;
  function saveNow() { clearTimeout(timer); timer = null; fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(V)); fs.renameSync(FILE + '.tmp', FILE); }
  const save = () => { clearTimeout(timer); timer = setTimeout(saveNow, 200); };
  if (fresh) saveNow();

  const codeOk = c => { const a = Buffer.from(String(c || '').toUpperCase().trim()), b = Buffer.from(V.code); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  const member = id => V.members.find(m => m.id === id && !m.gone);
  const activeMembers = () => V.members.filter(m => !m.gone).map(m => ({ id: m.id, name: m.name })).sort((a, b) => a.name.localeCompare(b.name, 'de'));

  // Ergebnis von der Anzeigetafel
  function addGame(b) {
    const gid = String(b.gid || '');
    if (!/^[\w-]{6,64}$/.test(gid)) throw new Error('Ungültige Spielkennung.');
    if (b.del) { // Ergebnis zurückgenommen (an der Tafel „Letzten Punkt zurück“)
      const i = V.games.findIndex(g => g.gid === gid);
      if (i >= 0) { V.games.splice(i, 1); save(); }
      return { ok: true };
    }
    if (V.games.some(g => g.gid === gid)) return { ok: true, dup: true };
    const game = String(b.game);
    if (!GAMES.includes(game)) throw new Error('Unbekanntes Spiel.');
    const solo = !!b.solo;
    if (solo && game !== '14.1') throw new Error('Allein trainieren gibt es nur bei 14.1.');
    const p = Array.isArray(b.p) ? b.p.map(String) : [];
    if (!member(p[0]) || (!solo && (!member(p[1]) || p[0] === p[1]))) throw new Error('Spieler stehen nicht in der Vereinsliste.');
    const n = solo ? 1 : 2, two = a => (Array.isArray(a) ? a : []).slice(0, n);
    const g = { gid, game, solo, p: solo ? [p[0]] : [p[0], p[1]] };
    g.score = two(b.score).map(x => int(x, -999, 9999));
    g.target = two(b.target).map(x => int(x, 1, 999));
    if (g.score.length !== n || g.target.length !== n) throw new Error('Ungültige Angaben im Ergebnis.');
    g.winner = solo ? 0 : int(b.winner, 0, 1);
    if (game === '14.1') { g.inn = two(b.inn).map(x => int(x, 0, 5000)); g.hs = two(b.hs).map(x => int(x, 0, 999)); if (g.inn.length !== n || g.hs.length !== n) throw new Error('Ungültige Angaben im Ergebnis.'); }
    // Zeitpunkt vom Tablet (nachgeschickte Spiele behalten ihre Zeit), sonst jetzt
    const now = Date.now(), at = Number(b.at);
    g.at = Number.isFinite(at) && at > now - 30 * 864e5 && at < now + 36e5 ? Math.round(at) : now;
    V.games.push(g);
    if (V.games.length > MAX_GAMES) V.games.splice(0, V.games.length - MAX_GAMES);
    save();
    return { ok: true };
  }

  // Spieler aus den Mannschaftspässen übernehmen: nur neue Namen; wer in der Liste entfernt wurde, kommt nicht wieder
  function addFromPass(teams) {
    let added = 0; const total = new Set();
    for (const t of teams) for (const raw of t.list) {
      const name = clean(raw, 40); if (name.length < 2) continue;
      total.add(name.toLowerCase());
      if (V.members.some(m => m.name.toLowerCase() === name.toLowerCase())) continue;
      V.members.push({ id: newId(), name, pass: true }); added++;
    }
    V.passSync = { at: Date.now(), added, total: total.size, teams: teams.map(t => t.team) };
    save();
    return V.passSync;
  }
  // Mitglied trägt sich am Tablet selbst ein (zählt sofort; der Vorstand sieht es als „neu“ und prüft)
  function selfAdd(raw, info = {}) {
    const name = clean(raw, 40).replace(/\s+/g, ' ');
    if (!/^[\p{L}][\p{L}'’. -]*[\p{L}.]$/u.test(name) || name.split(' ').filter(w => w.length >= 2).length < 2)
      throw new Error('Bitte Vor- und Nachname eintragen, z. B. „Tom Neubert“.');
    const old = V.members.find(m => m.name.toLowerCase() === name.toLowerCase());
    if (old && !old.gone) return { member: { id: old.id, name: old.name }, added: false };
    if (old) throw new Error('Dieser Name wurde aus der Vereinsliste entfernt. Bitte beim Vorstand melden.');
    const m = { id: newId(), name, fresh: true, at: Date.now(), src: clean(info.src, 40) };
    V.members.push(m); save();
    return { member: { id: m.id, name: m.name }, added: true };
  }
  // Verwaltung (/verein, mit Admin-PIN oder Turnierleitung mit Liga-Recht)
  function admin(msg) {
    const a = msg.a;
    if (a === 'vereinAdd') {
      const names = String(msg.names || '').split(/[\n,;]+/).map(s => clean(s, 40)).filter(s => s.length >= 2);
      if (!names.length) throw new Error('Bitte mindestens einen Namen eintragen.');
      for (const name of names) {
        const old = V.members.find(m => m.name.toLowerCase() === name.toLowerCase());
        if (old) old.gone = false; else V.members.push({ id: newId(), name });
      }
    } else if (a === 'vereinRename') {
      const m = member(msg.id), name = clean(msg.name, 40);
      if (!m) throw new Error('Spieler nicht gefunden.');
      if (name.length < 2) throw new Error('Name zu kurz.');
      if (V.members.some(x => x !== m && !x.gone && x.name.toLowerCase() === name.toLowerCase())) throw new Error('Diesen Namen gibt es schon.');
      m.name = name;
    } else if (a === 'vereinOk') {
      const m = member(msg.id); if (!m) throw new Error('Spieler nicht gefunden.');
      delete m.fresh;
    } else if (a === 'vereinRemove') {
      const m = member(msg.id); if (!m) throw new Error('Spieler nicht gefunden.');
      m.gone = true; // Spiele bleiben in der Statistik
    } else if (a === 'vereinCode') {
      V.code = newCode();
    } else if (a === 'vereinDelGame') {
      V.games = V.games.filter(g => g.gid !== msg.gid);
    } else if (a !== 'vereinGet') throw new Error('Unbekannte Aktion.');
    if (a !== 'vereinGet') save();
    return adminView();
  }
  const adminView = () => ({ t: 'verein', passSync: V.passSync || null, code: V.code, members: activeMembers(), fresh: V.members.filter(m => m.fresh && !m.gone).map(m => ({ id: m.id, name: m.name, at: m.at, src: m.src || '' })), games: V.games.length, recent: V.games.slice(-40).reverse() , all: V.members.map(m => ({ id: m.id, name: m.name })) });

  return {
    codeOk, addGame, admin, saveNow, addFromPass, selfAdd, view: adminView,
    players: () => ({ members: activeMembers() }),
    stats: () => ({ members: V.members.map(m => ({ id: m.id, name: m.name, gone: !!m.gone })), games: V.games }),
  };
}

module.exports = { create, GAMES };

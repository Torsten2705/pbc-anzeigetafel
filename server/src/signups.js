'use strict';
// Online-Anmeldung: Ausschreibungen, Selbst-Anmeldung der Spieler ohne Konto, Abmeldung mit Code.
// Kontaktdaten sieht nur die Turnierleitung; öffentlich erscheinen nur Name und Verein.
const crypto = require('node:crypto');

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }); // JJJJ-MM-TT

function isOpen(s) {
  return s.open && (!s.deadline || today() <= s.deadline) && (!s.max || s.entries.length < s.max);
}

function publicView(list) {
  return list.map(s => ({
    id: s.id, name: s.name, date: s.date, time: s.time, deadline: s.deadline, disc: s.disc, mode: s.mode,
    max: s.max, info: s.info, fee: s.fee, open: s.open, accepting: isOpen(s),
    entries: s.entries.map(e => ({ id: e.id, name: e.name, club: e.club })),
  }));
}

function adminView(list) {
  return list.map(s => Object.assign(publicView([s])[0], {
    entries: s.entries.map(e => ({ id: e.id, name: e.name, club: e.club, email: e.email || '', phone: e.phone || '', online: !!e.online, at: e.at })),
  }));
}

function create(list, cfg) {
  const name = clean(cfg.name, 80);
  if (!name) throw new Error('Bitte einen Namen für die Ausschreibung eintragen.');
  const s = {
    id: 's' + crypto.randomBytes(5).toString('hex'), name,
    date: clean(cfg.date, 10), time: clean(cfg.time, 5), deadline: clean(cfg.deadline, 10),
    disc: ['8', '9', '10', '14.1', 'multi', 'multiL'].includes(cfg.disc) ? cfg.disc : '9',
    mode: ['groups', 'double', 'double2', 'ko', 'sudden'].includes(cfg.mode) ? cfg.mode : 'double',
    max: Math.max(0, Math.min(256, +cfg.max || 0)), fee: clean(cfg.fee, 40), info: clean(cfg.info, 500),
    open: true, entries: [], createdAt: Date.now(),
  };
  list.unshift(s);
  return s;
}

// Selbst-Anmeldung ohne Konto: Name, Verein, Telefon oder E-Mail (eins reicht).
// Der Spieler bekommt einen kurzen Abmelde-Code; das Gerät merkt sich die Anmeldung.
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // ohne 0/O, 1/I/L
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(0, CODE_CHARS.length)]).join('');
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const normPhone = p => clean(p, 30).replace(/[^\d+ ()/-]/g, '');

function register(list, msg) {
  const s = list.find(x => x.id === msg.sid);
  if (!s) throw new Error('Diese Ausschreibung gibt es nicht mehr.');
  const name = clean(msg.name, 40), club = clean(msg.club, 60), email = clean(msg.email, 120).toLowerCase(), phone = normPhone(msg.phone);
  if (name.length < 3 || !/\s/.test(name)) throw new Error('Bitte Vor- und Nachnamen eintragen.');
  if (!email && phone.replace(/\D/g, '').length < 6) throw new Error('Bitte Telefonnummer oder E-Mail-Adresse eintragen, damit die Turnierleitung dich bei Änderungen erreicht.');
  if (email && !validEmail(email)) throw new Error('Die E-Mail-Adresse sieht nicht richtig aus.');
  if (!msg.consent) throw new Error('Bitte der Veröffentlichung deines Namens zustimmen.');
  if (!s.open) throw new Error('Die Anmeldung ist geschlossen.');
  if (s.deadline && today() > s.deadline) throw new Error('Der Meldeschluss ist vorbei.');
  if (s.max && s.entries.length >= s.max) throw new Error('Das Teilnehmerfeld ist voll.');
  if (s.entries.some(e => e.name.toLowerCase() === name.toLowerCase())) throw new Error(`„${name}“ ist schon angemeldet.`);
  const code = newCode();
  const e = { id: 'e' + crypto.randomBytes(5).toString('hex'), name, club, email, phone, tokenHash: hash(s.id + ':' + code), online: true, at: Date.now() };
  s.entries.push(e);
  return { sid: s.id, eid: e.id, code, entry: e, tournament: s };
}

// Abmelden mit dem Abmelde-Code (das Gerät schickt ihn automatisch mit, sonst eintippen)
function cancel(list, msg) {
  const s = list.find(x => x.id === msg.sid);
  if (!s) throw new Error('Diese Ausschreibung gibt es nicht mehr.');
  const h = hash(s.id + ':' + normCode(msg.code));
  const e = s.entries.find(x => x.tokenHash && x.tokenHash === h && (!msg.eid || x.id === msg.eid));
  if (!e) throw new Error(msg.eid && s.entries.some(x => x.id === msg.eid) ? 'Der Abmelde-Code stimmt nicht.' : 'Zu diesem Abmelde-Code gibt es keine Anmeldung.');
  s.entries = s.entries.filter(x => x !== e);
  return { tournament: s, entry: e };
}

// Datensparsamkeit: eine Woche nach dem Turnier werden Telefon und E-Mail gelöscht.
function purgeContacts(list, now = Date.now()) {
  let n = 0;
  for (const s of list) {
    const day = s.date || (s.createdAt ? new Date(s.createdAt + 60 * 86400000).toISOString().slice(0, 10) : '');
    if (!day || now < new Date(day + 'T00:00:00Z').getTime() + 8 * 86400000) continue;
    for (const e of s.entries) if (e.email || e.phone) { e.email = ''; e.phone = ''; n++; }
  }
  return n;
}

function adminAction(list, a) {
  const s = list.find(x => x.id === a.sid);
  if (a.a === 'signupCreate') return create(list, a.cfg || {});
  if (!s) throw new Error('Ausschreibung nicht gefunden.');
  switch (a.a) {
    case 'signupToggle': s.open = !s.open; break;
    case 'signupRemove': s.entries = s.entries.filter(e => e.id !== a.eid); break;
    case 'signupAdd': { // Nachmeldung durch die Turnierleitung
      const name = clean(a.name, 40);
      if (!name) throw new Error('Bitte einen Namen eintragen.');
      if (s.entries.some(e => e.name.toLowerCase() === name.toLowerCase())) throw new Error(`„${name}“ ist schon angemeldet.`);
      s.entries.push({ id: 'e' + crypto.randomBytes(5).toString('hex'), name, club: clean(a.club, 60), email: clean(a.email, 120), phone: clean(a.phone, 30), tokenHash: '', at: Date.now() });
      break;
    }
    case 'signupDelete': list.splice(list.indexOf(s), 1); break;
    default: throw new Error('Unbekannte Aktion.');
  }
}

module.exports = { publicView, adminView, register, cancel, adminAction, isOpen, purgeContacts, normCode };

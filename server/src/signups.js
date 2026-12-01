'use strict';
// Online-Anmeldung: Ausschreibungen, Selbst-Anmeldung der Spieler, Abmeldung mit Code.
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
    entries: s.entries.map(e => ({ id: e.id, name: e.name, club: e.club, email: e.email || '', phone: e.phone || '', contact: e.contact || '', account: !!e.playerId, at: e.at })),
  }));
}

function create(list, cfg) {
  const name = clean(cfg.name, 80);
  if (!name) throw new Error('Bitte einen Namen für die Ausschreibung eintragen.');
  const s = {
    id: 's' + crypto.randomBytes(5).toString('hex'), name,
    date: clean(cfg.date, 10), time: clean(cfg.time, 5), deadline: clean(cfg.deadline, 10),
    disc: ['8', '9', '10', '14.1'].includes(cfg.disc) ? cfg.disc : '9',
    mode: ['groups', 'double', 'ko'].includes(cfg.mode) ? cfg.mode : 'double',
    max: Math.max(0, Math.min(256, +cfg.max || 0)), fee: clean(cfg.fee, 40), info: clean(cfg.info, 500),
    open: true, entries: [], createdAt: Date.now(),
  };
  list.unshift(s);
  return s;
}

// Anmeldung eines registrierten Spielers (Konto aus accounts.js). Pro Konto nur eine Anmeldung je Ausschreibung.
function register(list, msg, player) {
  const s = list.find(x => x.id === msg.sid);
  if (!s) throw new Error('Diese Ausschreibung gibt es nicht mehr.');
  if (!player) throw new Error('Bitte zuerst registrieren oder anmelden.');
  if (s.entries.some(e => e.playerId === player.id)) throw new Error('Du bist für dieses Turnier schon angemeldet.');
  if (!s.open) throw new Error('Die Anmeldung ist geschlossen.');
  if (s.deadline && today() > s.deadline) throw new Error('Der Meldeschluss ist vorbei.');
  if (s.max && s.entries.length >= s.max) throw new Error('Das Teilnehmerfeld ist voll.');
  if (s.entries.some(e => e.name.toLowerCase() === player.name.toLowerCase())) throw new Error(`„${player.name}“ ist schon angemeldet.`);
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  const e = { id: 'e' + crypto.randomBytes(5).toString('hex'), playerId: player.id, name: player.name, club: player.club || '',
    email: player.email, phone: player.phone || '', tokenHash: hash(token), at: Date.now() };
  s.entries.push(e);
  return { sid: s.id, eid: e.id, token, name: e.name, tournament: s };
}

// Abmelden: angemeldet über das eigene Konto, oder mit dem Abmelde-Code aus der E-Mail
function cancel(list, msg, player) {
  const s = list.find(x => x.id === msg.sid);
  if (!s) throw new Error('Diese Ausschreibung gibt es nicht mehr.');
  let e;
  if (player) e = s.entries.find(x => x.playerId === player.id);
  else {
    e = s.entries.find(x => x.id === msg.eid);
    if (e && hash(String(msg.token || '').toUpperCase().trim()) !== e.tokenHash) throw new Error('Der Abmelde-Code stimmt nicht.');
  }
  if (!e) throw new Error('Diese Anmeldung gibt es nicht mehr.');
  s.entries = s.entries.filter(x => x !== e);
  return { tournament: s, entry: e };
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
      s.entries.push({ id: 'e' + crypto.randomBytes(5).toString('hex'), playerId: null, name, club: clean(a.club, 60), email: clean(a.email, 120), phone: clean(a.phone, 30), tokenHash: '', at: Date.now() });
      break;
    }
    case 'signupDelete': list.splice(list.indexOf(s), 1); break;
    default: throw new Error('Unbekannte Aktion.');
  }
}

function playerStatus(list, player) {
  return player ? list.filter(s => s.entries.some(e => e.playerId === player.id)).map(s => s.id) : [];
}

module.exports = { publicView, adminView, register, cancel, adminAction, isOpen, playerStatus };

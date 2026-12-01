'use strict';
// Spielerkonten ohne Passwort: Registrierung mit Name, E-Mail (Pflicht) und Telefon (optional).
// Bestätigung und spätere Anmeldung per 6-stelligem Code, der per E-Mail kommt.
// Ein Gerät merkt sich danach ein Sitzungs-Token.
const crypto = require('node:crypto');

const CODE_MINUTES = 15, MAX_TRIES = 5, MAX_CODES_PER_HOUR = 5, MAX_SESSIONS = 10;
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const normEmail = e => clean(e, 120).toLowerCase();
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const normPhone = p => clean(p, 30).replace(/[^\d+ ()/-]/g, '');

function publicPlayer(p) {
  return { id: p.id, name: p.name, email: p.email, phone: p.phone, club: p.club };
}

function newCode(p, now) {
  p.codeLog = (p.codeLog || []).filter(t => now - t < 3600000);
  if (p.codeLog.length >= MAX_CODES_PER_HOUR) throw new Error('Zu viele Codes angefordert. Bitte in einer Stunde erneut versuchen.');
  const code = String(crypto.randomInt(100000, 1000000));
  p.codeHash = hash(p.id + ':' + code); p.codeExp = now + CODE_MINUTES * 60000; p.codeTries = 0;
  p.codeLog.push(now);
  return code;
}

// Registrierung: legt ein Konto an (oder aktualisiert ein noch unbestätigtes) und liefert den Code für die Mail.
function register(list, msg, now = Date.now()) {
  const name = clean(msg.name, 40), email = normEmail(msg.email), phone = normPhone(msg.phone), club = clean(msg.club, 60);
  if (name.length < 3 || !/\s/.test(name)) throw new Error('Bitte Vor- und Nachnamen eintragen.');
  if (!validEmail(email)) throw new Error('Bitte eine gültige E-Mail-Adresse eintragen.');
  if (!msg.consent) throw new Error('Bitte der Speicherung deiner Daten zustimmen.');
  let p = list.find(x => x.email === email);
  if (p && p.verified) throw new Error('Für diese E-Mail-Adresse gibt es schon ein Konto. Bitte „Ich habe schon ein Konto“ wählen.');
  if (list.some(x => x.verified && x.name.toLowerCase() === name.toLowerCase() && x.email !== email))
    throw new Error(`Ein Spieler „${name}“ ist schon registriert. Falls du das bist, melde dich mit deiner E-Mail an. Sonst bitte den Namen unterscheidbar machen (z. B. mit zweitem Vornamen).`);
  if (!p) { p = { id: 'p' + crypto.randomBytes(6).toString('hex'), email, createdAt: now, verified: false, sessions: [] }; list.push(p); }
  Object.assign(p, { name, phone, club });
  return { player: p, code: newCode(p, now) };
}

// Anmeldung auf einem weiteren Gerät: Code an die bekannte Adresse
function requestLogin(list, msg, now = Date.now()) {
  const email = normEmail(msg.email);
  const p = list.find(x => x.email === email && x.verified);
  if (!p) throw new Error('Zu dieser E-Mail-Adresse gibt es kein bestätigtes Konto. Bitte zuerst registrieren.');
  return { player: p, code: newCode(p, now) };
}

function verify(list, msg, now = Date.now()) {
  const email = normEmail(msg.email);
  const p = list.find(x => x.email === email);
  if (!p || !p.codeHash) throw new Error('Bitte zuerst einen Code anfordern.');
  if (now > p.codeExp) throw new Error('Der Code ist abgelaufen. Bitte einen neuen anfordern.');
  if (p.codeTries >= MAX_TRIES) throw new Error('Zu viele Fehlversuche. Bitte einen neuen Code anfordern.');
  if (hash(p.id + ':' + String(msg.code || '').replace(/\D/g, '')) !== p.codeHash) {
    p.codeTries++;
    throw new Error('Der Code stimmt nicht.');
  }
  p.verified = true; p.codeHash = null; p.verifiedAt = p.verifiedAt || now;
  const token = crypto.randomBytes(24).toString('hex');
  p.sessions = [hash(token), ...(p.sessions || [])].slice(0, MAX_SESSIONS);
  return { player: p, token };
}

function bySession(list, token) {
  if (!token) return null;
  const h = hash(token);
  return list.find(p => p.verified && (p.sessions || []).includes(h)) || null;
}

function logout(list, token) {
  const p = bySession(list, token);
  if (p) p.sessions = p.sessions.filter(s => s !== hash(token));
}

function update(list, token, msg) {
  const p = bySession(list, token);
  if (!p) throw new Error('Bitte erneut anmelden.');
  if (msg.phone !== undefined) p.phone = normPhone(msg.phone);
  if (msg.club !== undefined) p.club = clean(msg.club, 60);
  return p;
}

function adminView(list) {
  return list.filter(p => p.verified).map(p => ({ id: p.id, name: p.name, email: p.email, phone: p.phone, club: p.club, createdAt: p.createdAt }));
}

function remove(list, id) {
  const i = list.findIndex(p => p.id === id);
  if (i >= 0) list.splice(i, 1);
}

module.exports = { register, requestLogin, verify, bySession, logout, update, adminView, remove, publicPlayer, normEmail };

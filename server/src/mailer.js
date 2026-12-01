'use strict';
// E-Mail-Versand. Ohne SMTP-Einstellungen landen die Mails nur im „Postausgang“,
// den die Turnierleitung sehen kann (zum Testen, bevor der Vereins-Mailserver steht).
const SMTP_HOST = process.env.SMTP_HOST || '';
const FROM = process.env.MAIL_FROM || process.env.SMTP_USER || 'turnier@localhost';
const PUBLIC_URL = (process.env.PUBLIC_URL || (process.env.DOMAIN ? 'https://' + process.env.DOMAIN : '')).replace(/\/$/, '');

let transport = null;
if (SMTP_HOST) {
  const nodemailer = require('nodemailer');
  transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: +process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

const outbox = []; // die letzten Mails (ohne SMTP: alle, mit SMTP: nur Fehlversuche)

async function send(mail) {
  const entry = Object.assign({ at: Date.now(), status: transport ? 'wird gesendet' : 'nicht versendet (kein Mailserver eingerichtet)' }, mail);
  if (!transport) {
    outbox.unshift(entry); outbox.length = Math.min(outbox.length, 50);
    console.log(`[Mail] an ${mail.to}: ${mail.subject}`);
    return entry;
  }
  try {
    await transport.sendMail({ from: FROM, to: mail.to, subject: mail.subject, text: mail.text });
    entry.status = 'versendet';
  } catch (e) {
    entry.status = 'Fehler: ' + e.message;
    outbox.unshift(entry); outbox.length = Math.min(outbox.length, 50);
    console.error('[Mail] Fehler', e.message);
  }
  return entry;
}

const signature = '\n\nSportliche Grüße\nPBC Gelnhausen e.V.';
const link = p => (PUBLIC_URL ? PUBLIC_URL + p : '');
const fmtDate = d => (d ? new Date(d + 'T12:00:00').toLocaleDateString('de-DE') : '');

const templates = {
  code: (name, code, isNew) => ({
    subject: `Dein Code: ${code}`,
    text: `Hallo ${name},\n\n${isNew ? 'danke für deine Registrierung bei der Turnieranmeldung des PBC Gelnhausen.' : 'du möchtest dich bei der Turnieranmeldung anmelden.'}\n\nDein Code lautet: ${code}\n\nGib ihn auf der Anmeldeseite ein. Er ist 15 Minuten gültig.\nWenn du das nicht warst, kannst du diese Mail ignorieren.${signature}`,
  }),
  signedUp: (name, t, token) => ({
    subject: `Anmeldung bestätigt: ${t.name}`,
    text: `Hallo ${name},\n\ndu bist angemeldet für:\n${t.name}${t.date ? '\n' + fmtDate(t.date) + (t.time ? ', ' + t.time + ' Uhr' : '') : ''}\n\nDein Abmelde-Code: ${token}\n\nAbmelden kannst du dich jederzeit auf der Anmeldeseite${link('/anmeldung') ? ':\n' + link('/anmeldung') : '.'}\nDort reicht ein Tipp, wenn du angemeldet bist, oder dieser Code.${signature}`,
  }),
  cancelled: (name, t) => ({
    subject: `Abmeldung: ${t.name}`,
    text: `Hallo ${name},\n\ndu bist vom Turnier „${t.name}“ abgemeldet.${signature}`,
  }),
};

module.exports = { send, templates, outbox, configured: () => !!transport };

'use strict';
// YouTube-Livestreams je Tisch: Die Turnierleitung trägt pro Tisch einen Link ein,
// gespeichert wird nur die Video-ID (11 Zeichen). Die Seite /live bettet sie ein.
const MAX_TABLES = 12;

// Akzeptiert die üblichen Formen: watch?v=ID, youtu.be/ID, /live/ID, /embed/ID,
// studio.youtube.com/video/ID/livestreaming oder nur die ID. Leer = kein Stream.
function videoId(input) {
  const s = String(input ?? '').trim();
  if (!s) return '';
  if (/^[\w-]{11}$/.test(s)) return s;
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { u = null; }
  if (u && /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/i.test(u.hostname)) {
    const v = u.searchParams.get('v');
    if (v && /^[\w-]{11}$/.test(v)) return v;
    const m = u.pathname.match(/^\/(?:live\/|embed\/|shorts\/|video\/)?([\w-]{11})(?:\/|$)/);
    if (m) return m[1];
  }
  throw new Error(`„${s.slice(0, 60)}“ ist kein YouTube-Link. Bitte den Link zum Livestream eintragen (z. B. https://youtube.com/live/…).`);
}

// links: { "1": "https://…", "2": "", … } → { "1": "ID", … } (nur Tische mit Stream)
function set(links) {
  const out = {};
  for (const [k, v] of Object.entries(links || {})) {
    const nr = +k;
    if (!Number.isInteger(nr) || nr < 1 || nr > MAX_TABLES) continue;
    const id = videoId(v);
    if (id) out[nr] = id;
  }
  return out;
}

module.exports = { videoId, set };

'use strict';
// Ligaspieltage (HPBV): Spielplan der Heimspiele, Aufstellung je Durchgang, Partien an die Tische.
// Ein laufender Spieltag ist ein „Container“ wie ein Turnier (t.matches), damit die Tisch-Tablets
// ihn mit denselben Aktionen bedienen (engine.tableAction). Partien haben eigene Disziplin und Ziel.
const E = require('./engine');
const DATA = require('./liga-data.json');

// Spielmodus laut HPBV-Spielberichten: 8 Partien in 2 Durchgängen
const DISC = ['14.1', '8', '9', '10', '14.1', '8', '10', '9'];
// Ausspielziele (14.1 in Bällen, sonst Race to) je Klasse
const ZIEL = {
  OL: { '14.1': 125, 8: 7, 9: 9, 10: 7 },
  VL: { '14.1': 100, 8: 6, 9: 7, 10: 6 },
  LL: { '14.1': 75, 8: 5, 9: 6, 10: 5 },
  BL: { '14.1': 50, 8: 4, 9: 5, 10: 4 },
};
const discName = d => (d === '14.1' ? '14.1 endlos' : d + '-Ball');
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = s => clean(s, 60).toLowerCase();
// Passnummer aus dem Mannschaftspass (VeVeTo, state.liga.pass), sonst null
const passNr = (L, team, name) => { const p = ((L && L.pass) || {})[team], n = norm(name); const x = p && n && p.list.find(y => norm(y.name) === n); return x ? x.nr : null; };

function init(state) {
  state.liga = state.liga || {};
  const L = state.liga;
  L.teams = L.teams && L.teams.length ? L.teams : DATA.teams;
  L.fixtures = L.fixtures && L.fixtures.length ? L.fixtures : DATA.fixtures.map(f => Object.assign({}, f));
  L.saison = L.saison || DATA.saison;
  L.days = L.days || {};
  L.veveto = DATA.veveto; // Saison und Staffel-IDs für die Mannschaftspässe (src/veveto.js)
  return L;
}

const team = (L, id) => L.teams.find(t => t.id === id);
const fixture = (L, fid) => L.fixtures.find(f => f.id === fid);
const dayOf = (L, fid) => L.days[fid];
const activeDays = L => Object.values(L.days || {}).filter(d => d.stage !== 'done');

function start(L, fid) {
  const f = fixture(L, fid);
  if (!f) throw new Error('Begegnung nicht gefunden.');
  if (L.days[fid]) return L.days[fid];
  const tm = team(L, f.team);
  const ziel = ZIEL[tm.klasse] || ZIEL.LL;
  const d = { id: 'L' + fid, kind: 'liga', fid, name: `${f.home} – ${f.away}`, liga: tm.liga, klasse: tm.klasse,
    home: f.home, away: f.away, date: f.date, brk: 'winner', // Sportprogramm Pool 1.2: Ligabetrieb mit Winnerbreak
    tables: 6, stage: 'lineup', round: 1, matches: {}, startedAt: Date.now() };
  DISC.forEach((disc, i) => {
    const id = `${d.id}-p${i + 1}`;
    d.matches[id] = { id, idx: i, prio: i, round: i < 4 ? 1 : 2, disc, race: ziel[disc], label: `Partie ${i + 1} · ${discName(disc)}`,
      p: [null, null], src: [null, null], score: [0, 0], status: 'open', table: null, want: null, winner: null, breaker: null, rack: 1, confirm: [false, false] };
  });
  L.days[fid] = d;
  return d;
}

const list = d => Object.values(d.matches).sort((a, b) => a.idx - b.idx);

// Aufstellung eines Durchgangs: rows = [{home, away, table}] für die 4 Partien
function lineup(L, fid, round, rows, short) {
  const d = dayOf(L, fid);
  if (!d) throw new Error('Spieltag nicht gestartet.');
  round = +round === 2 ? 2 : 1;
  const ms = list(d);
  if (round === 2 && ms.slice(0, 4).some(m => m.status !== 'done')) throw new Error('Der 2. Durchgang wird erst aufgestellt, wenn der 1. fertig ist.');
  const part = ms.filter(m => m.round === round);
  if (part.some(m => m.status !== 'open' && !m.forfeit)) throw new Error(`Der ${round}. Durchgang ist schon aufgestellt.`);
  if (!Array.isArray(rows) || rows.length !== 4) throw new Error('Bitte alle 4 Partien aufstellen.');
  // Mit drei Spielern angetreten (Heim/Gast): bleibt für den ganzen Spieltag bestehen
  if (Array.isArray(short)) [0, 1].forEach(k => { if (short[k] && !(d.short || [])[k]) setShort(d, k, false); });
  const errs = [];
  rows.forEach((r, k) => {
    const m = part[k];
    if (m.forfeit || isStruck(d, m)) return;
    const h = clean(r.home, 40), a = clean(r.away, 40), tb = +r.table;
    if (!h || !a) errs.push(`Partie ${m.idx + 1}: bitte beide Spieler eintragen.`);
    if (!(tb >= 1 && tb <= d.tables)) errs.push(`Partie ${m.idx + 1}: bitte einen Tisch 1–${d.tables} wählen.`);
  });
  // Ein Spieler darf an einem Spieltag dieselbe Disziplin nicht zweimal spielen
  const taken = ms.filter(m => m.round !== round && m.p[0]).flatMap(m => [[0, norm(m.p[0]), m.disc, m.idx], [1, norm(m.p[1]), m.disc, m.idx]]);
  rows.forEach((r, k) => {
    const m = part[k];
    if (m.forfeit || isStruck(d, m)) return;
    [[0, r.home], [1, r.away]].forEach(([side, nm]) => {
      const n = norm(nm); if (!n) return;
      const clash = taken.find(x => x[0] === side && x[1] === n && x[2] === m.disc);
      if (clash) errs.push(`${clean(nm, 40)} hat ${discName(m.disc)} schon in Partie ${clash[3] + 1} gespielt.`);
      taken.push([side, n, m.disc, m.idx]);
    });
  });
  if (errs.length) throw new Error(errs.join(' '));
  rows.forEach((r, k) => {
    if (part[k].forfeit || isStruck(d, part[k])) return;
    const p = [clean(r.home, 40), clean(r.away, 40)];
    Object.assign(part[k], { p, pn: [passNr(L, d.home, p[0]), passNr(L, d.away, p[1])], want: +r.table, status: 'ready' });
  });
  applyShort(d);
  d.round = round; d.stage = 'running';
  update(d);
}

// Verdeckte Aufstellung (Wunsch des Vereins): Heim stellt zuerst auf, die Namen bleiben auf dem Server
// (d.hidden) und gehen an niemanden, bis der Gast seine Spieler eingetragen hat. Dann wird beides
// zusammen als normale Aufstellung übernommen (lineup).
function lineupHome(L, fid, round, rows, short) {
  const d = dayOf(L, fid);
  if (!d) throw new Error('Spieltag nicht gestartet.');
  round = +round === 2 ? 2 : 1;
  const ms = list(d);
  if (round === 2 && ms.slice(0, 4).some(m => m.status !== 'done')) throw new Error('Der 2. Durchgang wird erst aufgestellt, wenn der 1. fertig ist.');
  const part = ms.filter(m => m.round === round);
  if (part.some(m => m.status !== 'open' && !m.forfeit)) throw new Error(`Der ${round}. Durchgang ist schon aufgestellt.`);
  if (d.hidden && d.hidden.round === round) throw new Error('Die Heimmannschaft hat schon aufgestellt.');
  if (!Array.isArray(rows) || rows.length !== 4) throw new Error('Bitte alle 4 Partien aufstellen.');
  if (Array.isArray(short) && short[0] && !(d.short || [])[0]) setShort(d, 0, false);
  const errs = [], taken = ms.filter(m => m.round !== round && m.p[0]).map(m => [norm(m.p[0]), m.disc, m.idx]);
  rows.forEach((r, k) => {
    const m = part[k];
    if (m.forfeit || isStruck(d, m)) return;
    const h = clean(r.home, 40), tb = +r.table, n = norm(h);
    if (!h) errs.push(`Partie ${m.idx + 1}: bitte den Heimspieler eintragen.`);
    if (!(tb >= 1 && tb <= d.tables)) errs.push(`Partie ${m.idx + 1}: bitte einen Tisch 1–${d.tables} wählen.`);
    const clash = n && taken.find(x => x[0] === n && x[1] === m.disc);
    if (clash) errs.push(`${h} hat ${discName(m.disc)} schon in Partie ${clash[2] + 1} gespielt.`);
    if (n) taken.push([n, m.disc, m.idx]);
  });
  if (errs.length) throw new Error(errs.join(' '));
  d.hidden = { round, at: Date.now(), rows: rows.map((r, k) => ({ home: clean(r.home, 40), table: +r.table || part[k].idx % 4 + 1 })) };
  update(d);
}
// Gast stellt auf: Heimnamen aus d.hidden dazunehmen, dann alles aufdecken
function lineupGuest(L, fid, round, rows, short) {
  const d = dayOf(L, fid);
  if (!d) throw new Error('Spieltag nicht gestartet.');
  round = +round === 2 ? 2 : 1;
  const h = d.hidden;
  if (!h || h.round !== round) throw new Error('Zuerst stellt die Heimmannschaft auf.');
  if (!Array.isArray(rows) || rows.length !== 4) throw new Error('Bitte alle 4 Partien aufstellen.');
  const all = rows.map((r, k) => ({ home: h.rows[k].home, away: r.away, table: h.rows[k].table }));
  lineup(L, fid, round, all, [false, !!(Array.isArray(short) && short[1])]);
  delete d.hidden;
}
// Für alle Seiten, Fernseher und Tablets: verdeckte Heimnamen entfernen (nur Durchgang und Tische bleiben)
function publicView(L) {
  const days = L && L.days || {};
  if (!Object.values(days).some(d => d.hidden)) return L;
  const out = {};
  Object.entries(days).forEach(([k, d]) => { out[k] = d.hidden ? Object.assign({}, d, { hidden: { round: d.hidden.round, tables: d.hidden.rows.map(r => r.table) } }) : d; });
  return Object.assign({}, L, { days: out });
}

// --- Mannschaft nur zu dritt (STO HPBV 2.2.8 (2)/(3), 2.2.13.1, Sportprogramm Pool 1.3 f) ---
// Kreis- bis Verbandsliga: In Hin- und Rückrunde wird die jeweils letzte Partie gestrichen und für die
// Mannschaft mit vier Spielern als spiellos gewonnen gewertet. Treten beide zu dritt an, bekommt jede
// Mannschaft eine der beiden Partien (hier: Hinrunde Heim, Rückrunde Gast). Oberliga: nicht erlaubt.
const LAST = [3, 7];
const isStruck = (d, m) => LAST.includes(m.idx) && (d.short || []).some(Boolean);
function forfeitWinner(d, m) {
  const sh = d.short || [false, false];
  if (sh[0] && sh[1]) return m.idx === 3 ? 0 : 1;
  return sh[0] ? 1 : 0;
}
// Gestrichene Partien eintragen, solange sie noch nicht gespielt werden
function applyShort(d) {
  if (!(d.short || []).some(Boolean)) return;
  for (const m of list(d)) {
    if (!LAST.includes(m.idx) || E.ACTIVE.includes(m.status) || (m.status === 'done' && !m.forfeit)) continue;
    const w = forfeitWinner(d, m), sc = [0, 0]; sc[w] = m.race;
    Object.assign(m, { status: 'done', forfeit: true, winner: w, score: sc, table: null, want: null,
      p: [d.short[0] ? '— (zu dritt)' : (m.p[0] || 'spiellos'), d.short[1] ? '— (zu dritt)' : (m.p[1] || 'spiellos')] });
  }
}
function setShort(d, k, run = true) {
  if (d.klasse === 'OL') throw new Error('In der Oberliga muss eine Mannschaft vollständig (mit vier Spielern) antreten. Sonst gilt die Begegnung als nicht angetreten (0:8).');
  const live = list(d).find(m => LAST.includes(m.idx) && E.ACTIVE.includes(m.status));
  if (live) throw new Error(`Partie ${live.idx + 1} läuft gerade. Erst vom Tisch nehmen.`);
  d.short = d.short || [false, false];
  d.short[k] = true;
  if (run) { applyShort(d); update(d); }
}

// Partien auf ihre gewählten Tische setzen, sobald der Tisch frei ist (busy = Tische, die anderswo belegt sind)
function assign(d, busy) {
  if (d.stage === 'done') return;
  const used = new Set(busy);
  for (const m of list(d)) if (E.ACTIVE.includes(m.status)) used.add(m.table);
  for (const m of list(d)) {
    if (m.status !== 'ready' || used.has(m.want)) continue;
    m.status = 'called'; m.table = m.want; m.calledAt = Date.now(); used.add(m.table);
  }
}

// Stand: Punkte (je Partie 1), Spiele (Summe aus 8-/9-/10-Ball; 14.1-Bälle zählen nicht)
function totals(d) {
  const t = { pkt: [0, 0], sp: [0, 0], done: 0 };
  for (const m of list(d)) {
    if (m.status !== 'done') continue;
    t.done++; t.pkt[m.winner]++;
    if (m.disc !== '14.1') { t.sp[0] += m.score[0]; t.sp[1] += m.score[1]; }
  }
  return t;
}

function update(d) {
  const ms = list(d);
  if (ms.every(m => m.status === 'done')) { d.stage = 'done'; d.finishedAt = d.finishedAt || Date.now(); }
  else if (d.stage === 'running' && ms.filter(m => m.round === d.round).every(m => m.status === 'done') && d.round === 1) d.stage = 'lineup';
}

function findMatch(L, id) {
  for (const d of Object.values(L.days || {})) if (d.matches[id]) return d;
  return null;
}

function addFixture(L, a) {
  const tm = team(L, a.team);
  if (!tm) throw new Error('Mannschaft wählen.');
  const date = clean(a.date, 10), away = clean(a.away, 60);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !away) throw new Error('Datum und Gegner eintragen.');
  const id = 'x' + Date.now().toString(36);
  L.fixtures.push({ id, team: tm.id, date, spieltag: null, home: tm.name, away, result: '' });
  return id;
}

function reset(L, fid) { delete L.days[fid]; }


// --- Zusammenspiel mit dem Server-Zustand {current, liga} (Server und Demo nutzen dasselbe) ---
const activeTables = t => (t ? Object.values(t.matches).filter(m => E.ACTIVE.includes(m.status)).map(m => m.table) : []);
const running = state => (state.current && state.current.stage !== 'done' ? state.current : null);
// Tische, die gerade durch Ligapartien belegt sind (für ein neues Turnier)
const busyTables = state => activeDays(state.liga || {}).flatMap(activeTables);

// Tische zwischen Turnier und Ligaspieltagen abstimmen: niemand bekommt einen Tisch, der anderswo belegt ist
function sync(state) {
  const days = activeDays(state.liga || {});
  const cur = running(state);
  if (cur) { cur.extraBusy = days.flatMap(activeTables); E.assignTables(cur); }
  for (const d of days) assign(d, activeTables(cur).concat(days.filter(x => x !== d).flatMap(activeTables)));
}

// Fertiger Spieltag: Ergebnis (Punkte) in den Spielplan schreiben
function finishDay(L, d) {
  if (d.stage !== 'done') return;
  const f = fixture(L, d.fid);
  const tt = totals(d);
  if (f) f.result = `${tt.pkt[0]}:${tt.pkt[1]}`;
}

// Aktionen des Spielführers (Turnierleitung, mit PIN)
function admin(state, msg) {
  const L = state.liga, a = msg.a;
  if (a === 'ligaStart') start(L, msg.fid);
  else if (a === 'ligaLineupHome') lineupHome(L, msg.fid, msg.round, msg.rows, msg.short);
  else if (a === 'ligaLineup') { const d = dayOf(L, msg.fid); lineupGuest(L, msg.fid, msg.round, msg.rows, msg.short); if (d) finishDay(L, d); }
  else if (a === 'ligaLineupHomeReset') { const d = dayOf(L, msg.fid); if (d && d.hidden) { delete d.hidden; update(d); } }
  else if (a === 'ligaShort') { // Mannschaft tritt nur mit drei Spielern an (z. B. 4. Spieler nicht erschienen)
    const d = dayOf(L, msg.fid);
    if (!d) throw new Error('Spieltag nicht gestartet.');
    setShort(d, +msg.side === 1 ? 1 : 0); finishDay(L, d);
  }
  else if (a === 'ligaReset') {
    const d = L.days[msg.fid];
    if (d && Object.values(d.matches).some(m => E.ACTIVE.includes(m.status))) throw new Error('Es laufen noch Partien an den Tischen. Erst vom Tisch nehmen.');
    reset(L, msg.fid);
  } else if (a === 'ligaFixture') addFixture(L, msg);
  else if (a === 'ligaTable') { // Tisch einer wartenden Partie ändern
    const d = findMatch(L, msg.id), m = d && d.matches[msg.id], tb = +msg.table;
    if (!m || m.status !== 'ready') throw new Error('Nur wartende Partien können umgesetzt werden.');
    if (!(tb >= 1 && tb <= d.tables)) throw new Error('Bitte einen Tisch 1–' + d.tables + ' wählen.');
    m.want = tb;
  } else if (a === 'ligaResult' || a === 'ligaRecall') {
    const d = findMatch(L, msg.id), m = d && d.matches[msg.id];
    if (!m || !m.p[0]) throw new Error('Diese Partie ist noch nicht aufgestellt.');
    E.adminAction(d, Object.assign({}, msg, { a: a === 'ligaResult' ? 'result' : 'recall' }));
    update(d); finishDay(L, d);
  } else throw new Error('Unbekannte Aktion.');
}

// Gehört die Aktion zur Mannschaft des Spielführers? (team = Mannschafts-ID, z. B. g3)
function teamOf(L, msg) {
  if (msg.a === 'ligaFixture') return msg.team || null;
  if (msg.fid) { const f = fixture(L, msg.fid); return f ? f.team : null; }
  if (msg.id) {
    const d = findMatch(L, msg.id) || Object.values(L.days || {}).find(x => x.id === msg.id);
    const f = d && fixture(L, d.fid); return f ? f.team : null;
  }
  return null;
}
const allowed = (state, team, msg) => !!team && teamOf(state.liga || {}, msg) === team;

// Aktion eines Tisch-Tablets; true, wenn sie zu einer Ligapartie gehörte
function table(state, msg) {
  const d = findMatch(state.liga || {}, msg.id);
  if (!d) return false;
  E.tableAction(d, msg); update(d); finishDay(state.liga, d);
  return true;
}

module.exports = { publicView, lineupHome, lineupGuest, passNr, setShort, applyShort, isStruck, sync, admin, table, allowed, teamOf, busyTables, DISC, ZIEL, init, start, lineup, assign, totals, update, findMatch, activeDays, addFixture, reset, list, discName };

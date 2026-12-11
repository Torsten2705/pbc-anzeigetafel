'use strict';
// Turnierkasse (Wunsch des Vereins, 11.12.2026):
// - je Spieler „bezahlt“ abhaken
// - Preisgeld = (Startgeld − Jackpot-Anteil) × zahlende Spieler, voll ausgeschüttet: 40 / 30 / 15 / 15 %
// - Jackpot: je zahlendem Spieler der Jackpot-Anteil dazu; je volle 50 € wird ein Spieler gezogen.
//   Geknackt → nächstes Turnier beginnt mit 50 €, sonst mit dem ganzen Betrag. Der Stand liegt
//   turnierübergreifend in state.jackpot und wird mit stand.json gespeichert.
// Die Kasse ist nicht öffentlich: publicState() gibt t.kasse nicht heraus.

const PCT = [40, 30, 15, 15];
const STEP = 50;          // je volle 50 € ein Spieler
const RESTART = 50;       // Start nach dem Knacken
const START = 300;        // Stand beim Einführen (Dezember 2026)
const DEFAULT_FEE = 15, DEFAULT_JP = 2;

const euro = v => Math.max(0, Math.min(100000, Math.round((+v || 0) * 100) / 100));
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);

function jackpot(state) {
  if (!state.jackpot || typeof state.jackpot.amount !== 'number') state.jackpot = { amount: START, log: [] };
  state.jackpot.log = state.jackpot.log || [];
  return state.jackpot;
}
function kasse(t) {
  if (!t.kasse) t.kasse = { fee: DEFAULT_FEE, jp: DEFAULT_JP, paid: {}, round: true, draw: null };
  return t.kasse;
}
// Vor dem Turnier (noch nicht ausgelost): eigene Kassenliste auf dem Server, wird beim Auslosen übernommen
function next(state) {
  if (!state.kasseNext) state.kasseNext = { fee: DEFAULT_FEE, jp: DEFAULT_JP, paid: {}, round: true, draw: null, names: [] };
  state.kasseNext.names = state.kasseNext.names || [];
  return state.kasseNext;
}
// Ziel der Kasse: laufendes Turnier, sonst die Liste für das nächste Turnier (pre)
function target(state) {
  if (state.current) return { t: state.current, pre: false };
  const k = next(state);
  return { t: { players: k.names, kasse: k }, pre: true };
}
// Beim Auslosen: Häkchen und Startgeld ins neue Turnier übernehmen
function attach(state, t) {
  const k = state.kasseNext;
  if (!k || !t) return;
  const paid = {};
  (t.players || []).forEach(p => { if (k.paid[p]) paid[p] = true; });
  t.kasse = { fee: k.fee, jp: k.jp, paid, round: k.round, draw: null };
  delete state.kasseNext;
}
const people = t => (t.players || []).filter(p => p && p !== '__FREILOS__');
const paidList = t => people(t).filter(p => kasse(t).paid[p]);

// Preisgeld ausrechnen; mit round: ganze Euro, der Rest (Cent) geht an Platz 1 → Summe = Topf
function prizes(pool, round) {
  const raw = PCT.map(x => pool * x / 100);
  if (!round) return raw.map(v => Math.round(v * 100) / 100);
  const out = raw.map(Math.floor);
  out[0] += Math.round((pool - out.reduce((a, b) => a + b, 0)) * 100) / 100;
  return out;
}
function calc(state, t) {
  const k = kasse(t), jp = jackpot(state), n = paidList(t).length;
  const fee = k.fee, part = Math.min(k.jp, k.fee);
  const income = fee * n, toJp = part * n, pool = Math.round((income - toJp) * 100) / 100;
  // Nach der Auslosung gilt der Betrag von damals (Häkchen danach ändern den Jackpot nicht mehr)
  const before = k.draw ? k.draw.before : jp.amount;
  const total = k.draw ? k.draw.total : Math.round((before + toJp) * 100) / 100;
  return { n, players: people(t).length, fee, part, income, toJp, pool, prizes: prizes(pool, k.round), pct: PCT,
    before, total, draws: Math.floor(total / STEP), step: STEP, restart: RESTART };
}
function view(state) {
  const { t, pre } = target(state), jp = jackpot(state);
  return { t: 'kasse', pre, done: !pre && !!(t.champion || t.stage === 'done'), name: pre ? '' : t.name, jackpot: { amount: jp.amount, log: jp.log.slice(0, 30) }, kasse: kasse(t), calc: calc(state, t), players: people(t) };
}

function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Aktionen der Turnierleitung; boss = Admin-PIN (nur der darf den Jackpot-Stand von Hand korrigieren)
function action(state, msg, boss, rnd = Math.random) {
  const a = msg.a, jp = jackpot(state);
  if (a === 'kasse') return view(state);
  if (a === 'kasseJackpotSet') {
    if (!boss) throw new Error('Den Jackpot-Stand ändert nur der Admin (Vorstand).');
    const t = state.current;
    if (t && t.kasse && t.kasse.draw && !t.kasse.draw.result) throw new Error('Erst die laufende Jackpot-Auslosung abschließen.');
    const v = euro(msg.amount);
    jp.log.unshift({ at: Date.now(), kind: 'set', from: jp.amount, next: v });
    jp.amount = v;
    return view(state);
  }
  const { t, pre } = target(state);
  const k = kasse(t);
  if (pre && /^kasse(Draw|DrawReset|Result|ResultUndo)$/.test(a)) throw new Error('Den Jackpot erst auslosen, wenn das Turnier ausgelost ist.');
  if (a === 'kasseNames') {
    if (!pre) throw new Error('Das Turnier ist schon ausgelost. Spieler kommen über „Neues Turnier“ dazu.');
    const add = (Array.isArray(msg.names) ? msg.names : []).map(x => clean(x, 80)).filter(x => x && x !== '__FREILOS__');
    const list = msg.replace ? [] : k.names.slice();
    for (const n of add) if (!list.some(x => x.toLowerCase() === n.toLowerCase())) list.push(n);
    if (list.length > 128) throw new Error('Höchstens 128 Spieler.');
    k.names.splice(0, k.names.length, ...list);
    Object.keys(k.paid).forEach(n => { if (!list.includes(n)) delete k.paid[n]; });
  } else if (a === 'kasseNameDel') {
    if (!pre) throw new Error('Das Turnier ist schon ausgelost.');
    const n = clean(msg.name, 80), i = k.names.indexOf(n);
    if (i >= 0) k.names.splice(i, 1);
    delete k.paid[n];
  } else if (a === 'kasseFee') {
    if (k.draw) throw new Error('Nach der Jackpot-Auslosung lässt sich das Startgeld nicht mehr ändern.');
    k.fee = euro(msg.fee); k.jp = Math.min(euro(msg.jp), k.fee);
  } else if (a === 'kasseRound') {
    k.round = !!msg.round;
  } else if (a === 'kassePaid') {
    const p = clean(msg.name, 80);
    if (!people(t).includes(p)) throw new Error('Diesen Spieler gibt es im Turnier nicht.');
    if (msg.paid) k.paid[p] = true; else delete k.paid[p];
  } else if (a === 'kasseAllPaid') {
    k.paid = {};
    if (msg.paid) people(t).forEach(p => { k.paid[p] = true; });
  } else if (a === 'kasseDraw') {
    if (k.draw && k.draw.result) throw new Error('Der Jackpot ist für dieses Turnier schon abgeschlossen.');
    const c = calc(state, Object.assign({}, t, { kasse: Object.assign({}, k, { draw: null }) }));
    const pool = paidList(t);
    if (!pool.length) throw new Error('Noch niemand hat bezahlt.');
    if (c.draws < 1) throw new Error('Im Jackpot sind weniger als 50 €, es wird niemand gezogen.');
    k.draw = { at: Date.now(), before: c.before, add: c.toJp, total: c.total, names: shuffle(pool.slice(), rnd).slice(0, c.draws), result: null, winner: '' };
  } else if (a === 'kasseDrawReset') {
    if (k.draw && k.draw.result) throw new Error('Erst „Rückgängig“, dann neu auslosen.');
    k.draw = null;
  } else if (a === 'kasseResult') {
    const d = k.draw;
    if (!d) throw new Error('Erst die Jackpot-Spieler auslosen.');
    if (d.result) throw new Error('Das Ergebnis ist schon eingetragen.');
    const cracked = !!msg.cracked, w = clean(msg.winner, 80);
    if (cracked && !d.names.includes(w)) throw new Error('Bitte einen der gezogenen Spieler wählen.');
    d.result = cracked ? 'cracked' : 'open'; d.winner = cracked ? w : '';
    d.prev = jp.amount;
    jp.amount = cracked ? RESTART : d.total;
    jp.log.unshift({ at: Date.now(), kind: 'turnier', tid: t.id, name: t.name, total: d.total, cracked, winner: d.winner, next: jp.amount });
  } else if (a === 'kasseResultUndo') {
    const d = k.draw;
    if (!d || !d.result) throw new Error('Es gibt nichts zurückzunehmen.');
    jp.amount = d.prev;
    const i = jp.log.findIndex(x => x.kind === 'turnier' && x.tid === t.id);
    if (i >= 0) jp.log.splice(i, 1);
    d.result = null; d.winner = ''; delete d.prev;
  } else throw new Error('Unbekannte Aktion.');
  return view(state);
}

// Für den öffentlichen Stand: Kasse (wer bezahlt hat) entfernen
const publicTournament = t => { if (!t || !t.kasse) return t; const c = Object.assign({}, t); delete c.kasse; return c; };

module.exports = { action, view, attach, calc, prizes, publicTournament, jackpot, PCT, STEP, RESTART, START };
